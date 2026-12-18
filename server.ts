import 'dotenv/config';
import express from 'express';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { SEED_FAMILY_SPACES } from './src/data/seedFamily.ts';
import type { FamilySpaceData, ChatMessage, FamilyAnnouncement } from './src/types/family.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'family_store.json');

interface StoreState {
  families: FamilySpaceData[];
}

function loadStore(): StoreState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreState;
      if (Array.isArray(parsed.families) && parsed.families.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read existing family store, initializing seed state:', err);
  }
  const initial: StoreState = { families: structuredClone(SEED_FAMILY_SPACES) };
  persistStore(initial);
  return initial;
}

function persistStore(state: StoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Unable to write store file to disk (running in memory):', err);
  }
}

let store: StoreState = loadStore();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  const httpServer = createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const pathname = new URL(
        request.url || '/',
        `http://${request.headers.host || 'localhost'}`,
      ).pathname;
      if (pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  interface ClientMeta {
    socket: WebSocket;
    familyId: string;
    memberId: string;
  }

  const clients = new Set<ClientMeta>();

  function broadcastToFamily(familyId: string, payload: unknown, excludeSocket?: WebSocket) {
    const encoded = JSON.stringify(payload);
    for (const client of clients) {
      if (
        client.familyId === familyId &&
        client.socket !== excludeSocket &&
        client.socket.readyState === WebSocket.OPEN
      ) {
        client.socket.send(encoded);
      }
    }
  }

  function getOnlineMemberIds(familyId: string): string[] {
    const ids = new Set<string>();
    for (const c of clients) {
      if (c.familyId === familyId && c.memberId) {
        ids.add(c.memberId);
      }
    }
    return Array.from(ids);
  }

  wss.on('connection', (socket) => {
    const meta: ClientMeta = { socket, familyId: '', memberId: '' };
    clients.add(meta);

    socket.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type: string;
          familyId?: string;
          memberId?: string;
          message?: ChatMessage;
          announcement?: FamilyAnnouncement;
          family?: FamilySpaceData;
          callState?: { active: boolean; roomName: string; starterName: string };
        };

        if (msg.type === 'room:join' && msg.familyId) {
          meta.familyId = msg.familyId;
          meta.memberId = msg.memberId ?? '';
          const onlineMemberIds = getOnlineMemberIds(meta.familyId);
          socket.send(JSON.stringify({ type: 'presence:update', onlineMemberIds }));
          broadcastToFamily(meta.familyId, { type: 'presence:update', onlineMemberIds }, socket);
        } else if (msg.type === 'chat:send' && msg.familyId && msg.message) {
          const family = store.families.find((f) => f.id === msg.familyId);
          if (family) {
            const exists = family.messages.some((m) => m.id === msg.message!.id);
            if (!exists) {
              family.messages.push(msg.message);
              persistStore(store);
            }
            broadcastToFamily(msg.familyId, { type: 'chat:message', message: msg.message });
          }
        } else if (msg.type === 'announcement:create' && msg.familyId && msg.announcement) {
          const family = store.families.find((f) => f.id === msg.familyId);
          if (family) {
            const exists = family.announcements.some((a) => a.id === msg.announcement!.id);
            if (!exists) {
              family.announcements.unshift(msg.announcement);
              persistStore(store);
            }
            broadcastToFamily(msg.familyId, {
              type: 'announcement:created',
              announcement: msg.announcement,
            });
          }
        } else if (msg.type === 'state:sync' && msg.family) {
          const idx = store.families.findIndex((f) => f.id === msg.family!.id);
          if (idx >= 0) {
            store.families[idx] = msg.family;
          } else {
            store.families.push(msg.family);
          }
          persistStore(store);
          broadcastToFamily(
            msg.family.id,
            { type: 'state:updated', family: msg.family },
            socket,
          );
        } else if (msg.type === 'call:status' && msg.familyId && msg.callState) {
          broadcastToFamily(msg.familyId, { type: 'call:status', callState: msg.callState }, socket);
        }
      } catch (err) {
        console.error('WebSocket message handling error:', err);
      }
    });

    socket.on('close', () => {
      const prevFamilyId = meta.familyId;
      clients.delete(meta);
      if (prevFamilyId) {
        broadcastToFamily(prevFamilyId, {
          type: 'presence:update',
          onlineMemberIds: getOnlineMemberIds(prevFamilyId),
        });
      }
    });
  });

  // --- Family CRUD & Registration API ---
  app.get('/api/families', (_req, res) => {
    res.json({ families: store.families });
  });

  app.post('/api/families', (req, res) => {
    try {
      const { name, country, primaryLanguage, currency, timezone, structure, founderName } =
        req.body as {
          name: string;
          country: string;
          primaryLanguage: string;
          currency: string;
          timezone: string;
          structure: FamilySpaceData['structure'];
          founderName: string;
        };

      if (!name?.trim() || !founderName?.trim()) {
        res.status(400).json({ error: 'Family name and founder name are required.' });
        return;
      }

      const id = `fam-${Date.now()}`;
      const ownerId = `mem-${Date.now()}`;
      const inviteCode = `FS-${name
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 6)
        .toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

      const newFamily: FamilySpaceData = {
        ...structuredClone(SEED_FAMILY_SPACES[0]),
        id,
        name: name.trim(),
        structure: structure || 'Existing Family',
        inviteCode,
        country: country || 'Rwanda',
        primaryLanguage: primaryLanguage || 'English',
        currency: currency || 'USD',
        timezone: timezone || 'UTC',
        members: [
          {
            id: ownerId,
            name: founderName.trim(),
            role: 'owner',
            relationship: 'Family Owner',
            branchId: `branch-${id}`,
            country: country || 'Rwanda',
            city: 'Home City',
            timezone: timezone || 'UTC',
            language: primaryLanguage || 'English',
            birthYear: 1990,
            consentToShareLivingDetails: true,
            childProtectionRestricted: false,
            parentIds: [],
            bio: 'Creator of this private Family Space.',
          },
        ],
        branches: [
          {
            id: `branch-${id}`,
            name: 'Primary Household',
            region: country || 'Global',
            privacyLevel: 'private',
            leadMemberId: ownerId,
            description: 'Founding household branch.',
          },
        ],
        announcements: [
          {
            id: `ann-${Date.now()}`,
            title: `Welcome to ${name.trim()}`,
            body: 'Your private family space is ready. Invite relatives across countries using your family invite code.',
            authorId: ownerId,
            createdAt: new Date().toISOString(),
            category: 'Household',
            sourceLanguage: primaryLanguage || 'English',
          },
        ],
        rooms: [
          {
            id: `room-${id}-main`,
            name: 'Family Main Room',
            type: 'group',
            description: 'Main private chat for all registered family members.',
            participantIds: [ownerId],
            childSafe: true,
          },
        ],
        messages: [],
        tasks: [],
        events: [],
        properties: [],
        maintenanceRequests: [],
        educationRecords: [],
        healthRecords: [],
        transactions: [],
        problemCases: [],
        memories: [],
      };

      store.families.push(newFamily);
      persistStore(store);
      res.status(201).json({ family: newFamily });
    } catch (error) {
      console.error('Create family failed:', error);
      res.status(500).json({ error: 'Unable to create family space.' });
    }
  });

  app.post('/api/families/join', (req, res) => {
    const { inviteCode, memberName, relationship, country, language, timezone, role } = req.body as {
      inviteCode: string;
      memberName: string;
      relationship?: string;
      country?: string;
      language?: string;
      timezone?: string;
      role?: FamilySpaceData['members'][number]['role'];
    };

    const family = store.families.find(
      (f) => f.inviteCode.toUpperCase() === (inviteCode || '').trim().toUpperCase(),
    );
    if (!family) {
      res.status(404).json({ error: 'No family space matches that invite code.' });
      return;
    }
    if (!memberName?.trim()) {
      res.status(400).json({ error: 'Your name is required to join.' });
      return;
    }

    const newMember = {
      id: `mem-${Date.now()}`,
      name: memberName.trim(),
      role: role || 'invited_relative',
      relationship: relationship?.trim() || 'Family Member',
      branchId: family.branches[0]?.id || 'branch-default',
      country: country || family.country,
      city: 'Connected Member',
      timezone: timezone || family.timezone,
      language: language || family.primaryLanguage,
      birthYear: 1995,
      consentToShareLivingDetails: true,
      childProtectionRestricted: role === 'young',
      parentIds: [],
    };

    family.members.push(newMember);
    for (const room of family.rooms) {
      if (room.type === 'group') {
        room.participantIds.push(newMember.id);
      }
    }
    persistStore(store);
    broadcastToFamily(family.id, { type: 'state:updated', family });
    res.json({ family, memberId: newMember.id });
  });

  app.put('/api/families/:familyId', (req, res) => {
    const { familyId } = req.params;
    const updated = req.body as FamilySpaceData;
    if (!updated || updated.id !== familyId) {
      res.status(400).json({ error: 'Invalid family payload.' });
      return;
    }
    const idx = store.families.findIndex((f) => f.id === familyId);
    if (idx >= 0) {
      store.families[idx] = updated;
    } else {
      store.families.push(updated);
    }
    persistStore(store);
    broadcastToFamily(familyId, { type: 'state:updated', family: updated });
    res.json({ family: updated });
  });

  app.post('/api/families/:familyId/reset', (req, res) => {
    const { familyId } = req.params;
    const seedMatch = SEED_FAMILY_SPACES.find((f) => f.id === familyId) || SEED_FAMILY_SPACES[0];
    const cloned = structuredClone(seedMatch);
    cloned.id = familyId;
    const idx = store.families.findIndex((f) => f.id === familyId);
    if (idx >= 0) {
      store.families[idx] = cloned;
    }
    persistStore(store);
    broadcastToFamily(familyId, { type: 'state:updated', family: cloned });
    res.json({ family: cloned });
  });

  // --- Gemini AI: International Translation Endpoint ---
  app.post('/api/ai/translate', async (req, res) => {
    try {
      const { text, targetLanguage } = req.body as { text: string; targetLanguage: string };
      if (!text?.trim() || !targetLanguage?.trim()) {
        res.status(400).json({ error: 'Text and target language are required.' });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Detect the source language and translate the following family message faithfully and warmly into ${targetLanguage}:\n\n"${text}"`,
        system_instruction:
          'You are an accurate, culturally respectful international family translator. Preserve names, dates, and tone.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              detectedLanguage: { type: 'string', description: 'Detected source language name' },
              translatedText: { type: 'string', description: 'Faithful translation in target language' },
            },
            required: ['detectedLanguage', 'translatedText'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson) as {
        detectedLanguage: string;
        translatedText: string;
      };
      res.json(parsed);
    } catch (error: unknown) {
      console.error('Translation API error:', error);
      const message = error instanceof Error ? error.message : 'Translation failed.';
      res.status(500).json({ error: message });
    }
  });

  // --- Gemini AI: Family Assistant Endpoint ---
  app.post('/api/ai/assistant', async (req, res) => {
    try {
      const { prompt, mode, familyContext, language } = req.body as {
        prompt: string;
        mode?: string;
        familyContext?: Record<string, unknown>;
        language?: string;
      };

      if (!prompt?.trim()) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const ai = getGeminiClient();
      const systemInstruction = `You are the FAMILY SPACE AI Assistant inside a private global family management platform founded by Nayituriki Emmanuel.
Respond in ${language || 'English'} using clear, warm, practical structure (short headings and actionable bullets, no markdown clutter or jargon).
CRITICAL PRIVACY & SAFETY PRINCIPLES:
1. Respect family privacy: never claim access to private 1-on-1 conversations or unauthorized personal financial transactions.
2. Never make unilateral decisions on behalf of family members — offer balanced options and encourage family consensus.
3. Safety first: if the user describes abuse, threats, domestic violence, child harm, or severe safety risks, explicitly advise contacting local emergency services or licensed support professionals and do NOT recommend private family mediation.
4. For health, legal, or marriage matters, provide educational information only and remind users to consult licensed healthcare or legal professionals.
Active assistant mode: ${mode || 'general'}.`;

      const contextText = familyContext
        ? `Sanitized Family Context (authorized summary only):\n${JSON.stringify(familyContext, null, 2)}\n\n`
        : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `${contextText}User request: ${prompt}`,
        system_instruction: systemInstruction,
        store: false,
      });

      res.json({
        reply: interaction.output_text?.trim() || 'No response generated.',
      });
    } catch (error: unknown) {
      console.error('Family AI Assistant error:', error);
      const message = error instanceof Error ? error.message : 'AI assistant request failed.';
      res.status(500).json({ error: message });
    }
  });

  // --- Gemini AI: 8-Stage Family Problem Solver Helper ---
  app.post('/api/ai/problem-solver', async (req, res) => {
    try {
      const { problemCase, language } = req.body as {
        problemCase: {
          title: string;
          category: string;
          currentStage: number;
          summary: string;
          perspectives: { memberId: string; statement: string }[];
          safetyFlagged: boolean;
        };
        language?: string;
      };

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Review this family problem-solving case at Stage ${problemCase.currentStage} of 8:
Title: ${problemCase.title}
Category: ${problemCase.category}
Summary: ${problemCase.summary}
Safety Flagged by User: ${problemCase.safetyFlagged}
Member Perspectives: ${JSON.stringify(problemCase.perspectives)}

Respond in ${language || 'English'}. First assess if there are any signs of abuse, threats, coercion, or safety risk. If safety risk exists, set safetyConcernDetected=true and recommend professional crisis/support resources instead of mediation. Otherwise provide calm, neutral questions for the current stage, 3 constructive solution ideas, and an appropriate professional referral category (e.g., family counselor, financial educator, pediatric advisor).`,
        system_instruction:
          'You are a trauma-informed family problem-solving guide. Never force mediation if abuse, threats, or safety risks exist. Never judge or take sides.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              safetyConcernDetected: { type: 'boolean' },
              safetyGuidance: { type: 'string' },
              stageCoaching: { type: 'string' },
              suggestedSolutions: {
                type: 'array',
                items: { type: 'string' },
              },
              recommendedProfessionalType: { type: 'string' },
            },
            required: [
              'safetyConcernDetected',
              'safetyGuidance',
              'stageCoaching',
              'suggestedSolutions',
              'recommendedProfessionalType',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      res.json(parsed);
    } catch (error: unknown) {
      console.error('Problem Solver AI error:', error);
      const message = error instanceof Error ? error.message : 'Problem solver assistant failed.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`FAMILY SPACE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FAMILY SPACE server:', err);
  process.exit(1);
});
