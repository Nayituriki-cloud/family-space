import type { DateFormatOption, FamilyRole } from '../types/family';

export const GLOBAL_COUNTRIES = [
  'Rwanda',
  'United Kingdom',
  'Canada',
  'United States',
  'France',
  'Kenya',
  'Uganda',
  'South Africa',
  'Nigeria',
  'Ghana',
  'Germany',
  'Belgium',
  'Switzerland',
  'India',
  'Japan',
  'Brazil',
  'Australia',
  'United Arab Emirates',
  'Singapore',
  'Spain',
  'Portugal',
  'Netherlands',
  'Sweden',
  'Italy',
];

export const INTERNATIONAL_LANGUAGES = [
  'English',
  'French',
  'Kinyarwanda',
  'Swahili',
  'Spanish',
  'Portuguese',
  'Arabic',
  'German',
  'Mandarin Chinese',
  'Hindi',
  'Japanese',
  'Korean',
  'Italian',
  'Dutch',
];

export const CURRENCIES = [
  { code: 'USD', label: 'US Dollar ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'British Pound (£)' },
  { code: 'RWF', label: 'Rwandan Franc (FRw)' },
  { code: 'CAD', label: 'Canadian Dollar (CA$)' },
  { code: 'KES', label: 'Kenyan Shilling (KSh)' },
  { code: 'NGN', label: 'Nigerian Naira (₦)' },
  { code: 'ZAR', label: 'South African Rand (R)' },
  { code: 'INR', label: 'Indian Rupee (₹)' },
  { code: 'JPY', label: 'Japanese Yen (¥)' },
  { code: 'AED', label: 'UAE Dirham (AED)' },
  { code: 'BRL', label: 'Brazilian Real (R$)' },
];

export const TIMEZONES = [
  'Africa/Kigali',
  'Africa/Nairobi',
  'Africa/Lagos',
  'Africa/Johannesburg',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/Toronto',
  'America/New_York',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney',
  'UTC',
];

export const ROLE_LABELS: Record<FamilyRole, string> = {
  owner: 'Family Owner',
  admin: 'Family Administrator',
  parent: 'Parent / Guardian',
  adult: 'Adult Member',
  young: 'Young Member',
  invited_relative: 'Invited Relative',
  advisor: 'Authorized Advisor',
};

export interface RolePermissions {
  canManageFamilySettings: boolean;
  canInviteMembers: boolean;
  canViewFullFinances: boolean;
  canEditFinances: boolean;
  canViewSensitiveCases: boolean;
  canExportTreeWithConsent: boolean;
  canModerateRooms: boolean;
  canAccessPrivateAdultDocs: boolean;
  isChildProtected: boolean;
}

export function getRolePermissions(role: FamilyRole, childProtectionEnabled: boolean): RolePermissions {
  switch (role) {
    case 'owner':
      return {
        canManageFamilySettings: true,
        canInviteMembers: true,
        canViewFullFinances: true,
        canEditFinances: true,
        canViewSensitiveCases: true,
        canExportTreeWithConsent: true,
        canModerateRooms: true,
        canAccessPrivateAdultDocs: true,
        isChildProtected: false,
      };
    case 'admin':
      return {
        canManageFamilySettings: true,
        canInviteMembers: true,
        canViewFullFinances: true,
        canEditFinances: true,
        canViewSensitiveCases: true,
        canExportTreeWithConsent: true,
        canModerateRooms: true,
        canAccessPrivateAdultDocs: true,
        isChildProtected: false,
      };
    case 'parent':
      return {
        canManageFamilySettings: false,
        canInviteMembers: true,
        canViewFullFinances: true,
        canEditFinances: true,
        canViewSensitiveCases: true,
        canExportTreeWithConsent: true,
        canModerateRooms: true,
        canAccessPrivateAdultDocs: true,
        isChildProtected: false,
      };
    case 'adult':
      return {
        canManageFamilySettings: false,
        canInviteMembers: true,
        canViewFullFinances: true,
        canEditFinances: true,
        canViewSensitiveCases: true,
        canExportTreeWithConsent: true,
        canModerateRooms: false,
        canAccessPrivateAdultDocs: true,
        isChildProtected: false,
      };
    case 'young':
      return {
        canManageFamilySettings: false,
        canInviteMembers: false,
        canViewFullFinances: false,
        canEditFinances: false,
        canViewSensitiveCases: false,
        canExportTreeWithConsent: false,
        canModerateRooms: false,
        canAccessPrivateAdultDocs: false,
        isChildProtected: childProtectionEnabled,
      };
    case 'invited_relative':
      return {
        canManageFamilySettings: false,
        canInviteMembers: false,
        canViewFullFinances: false,
        canEditFinances: false,
        canViewSensitiveCases: false,
        canExportTreeWithConsent: false,
        canModerateRooms: false,
        canAccessPrivateAdultDocs: false,
        isChildProtected: false,
      };
    case 'advisor':
      return {
        canManageFamilySettings: false,
        canInviteMembers: false,
        canViewFullFinances: true,
        canEditFinances: false,
        canViewSensitiveCases: true,
        canExportTreeWithConsent: false,
        canModerateRooms: false,
        canAccessPrivateAdultDocs: false,
        isChildProtected: false,
      };
  }
}

export function formatCurrency(amount: number, currencyCode: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode || 'USD',
      maximumFractionDigits: currencyCode === 'RWF' || currencyCode === 'JPY' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(2)}`;
  }
}

export function formatDateByPreference(dateStr: string, format: DateFormatOption): string {
  if (!dateStr) return '';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = String(parsed.getFullYear());
  if (format === 'DD/MM/YYYY') return `${day}/${month}/${year}`;
  if (format === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  return `${year}-${month}-${day}`;
}

export function formatLocalTimeInZone(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '--:--';
  }
}

const UI_TRANSLATIONS: Record<string, Record<string, string>> = {
  English: {
    welcome: 'Welcome to your family space',
    subtitle: 'Your private place to connect, organize and grow together.',
    home: 'Home',
    myFamily: 'My Family',
    familyTree: 'Family Tree',
    communication: 'Communication',
    familyActivities: 'Family Activities',
    familyFinance: 'Family Finance',
    problemSolver: 'Problem Solver',
    familyMemories: 'Family Memories',
    aiAssistant: 'AI Assistant',
    settings: 'Settings',
  },
  French: {
    welcome: 'Bienvenue dans votre espace familial',
    subtitle: 'Votre lieu privé pour vous connecter, organiser et grandir ensemble.',
    home: 'Accueil',
    myFamily: 'Ma Famille',
    familyTree: 'Arbre Généalogique',
    communication: 'Communication',
    familyActivities: 'Activités Familiales',
    familyFinance: 'Finances Familiales',
    problemSolver: 'Résolution de Problèmes',
    familyMemories: 'Souvenirs Familiaux',
    aiAssistant: 'Assistant IA',
    settings: 'Paramètres',
  },
  Kinyarwanda: {
    welcome: 'Murakaza neza mu rugo rw’umuryango',
    subtitle: 'Ahantu hihariye ho guhura, gutegura no gukura hamwe.',
    home: 'Ahabanza',
    myFamily: 'Umuryango Wanjye',
    familyTree: 'Igisekuru cy’Umuryango',
    communication: 'Itumanaho',
    familyActivities: 'Ibikorwa by’Umuryango',
    familyFinance: 'Imari y’Umuryango',
    problemSolver: 'Gukemura Ibibazo',
    familyMemories: 'Urwibutso rw’Umuryango',
    aiAssistant: 'Umufasha wa AI',
    settings: 'Igenamiterere',
  },
  Spanish: {
    welcome: 'Bienvenido a tu espacio familiar',
    subtitle: 'Tu lugar privado para conectar, organizar y crecer juntos.',
    home: 'Inicio',
    myFamily: 'Mi Familia',
    familyTree: 'Árbol Familiar',
    communication: 'Comunicación',
    familyActivities: 'Actividades',
    familyFinance: 'Finanzas',
    problemSolver: 'Solucionador',
    familyMemories: 'Recuerdos',
    aiAssistant: 'Asistente IA',
    settings: 'Configuración',
  },
  Swahili: {
    welcome: 'Karibu kwenye nafasi ya familia yako',
    subtitle: 'Mahali penu pa faragha pa kuunganika, kupanga na kukua pamoja.',
    home: 'Nyumbani',
    myFamily: 'Familia Yangu',
    familyTree: 'Mti wa Familia',
    communication: 'Mawasiliano',
    familyActivities: 'Shughuli za Familia',
    familyFinance: 'Fedha za Familia',
    problemSolver: 'Mtatuzi wa Matatizo',
    familyMemories: 'Kumbukumbu',
    aiAssistant: 'Msaidizi wa AI',
    settings: 'Mipangilio',
  },
};

export function getLocalizedLabels(language: string): Record<string, string> {
  return UI_TRANSLATIONS[language] ?? UI_TRANSLATIONS.English;
}
