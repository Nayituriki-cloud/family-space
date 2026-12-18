export type FamilyRole =
  | 'owner'
  | 'admin'
  | 'parent'
  | 'adult'
  | 'young'
  | 'invited_relative'
  | 'advisor';

export type NavSection =
  | 'home'
  | 'my-family'
  | 'family-tree'
  | 'communication'
  | 'family-activities'
  | 'family-finance'
  | 'problem-solver'
  | 'family-memories'
  | 'ai-assistant'
  | 'settings';

export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export type FamilyStructure =
  | 'Existing Family'
  | 'Newly Formed Family'
  | 'Married Couple'
  | 'Single Parent Household'
  | 'Extended Multi-Generation Family'
  | 'Cross-Border Diaspora Family';

export interface FamilyMember {
  id: string;
  name: string;
  role: FamilyRole;
  relationship: string;
  branchId: string;
  country: string;
  city: string;
  timezone: string;
  language: string;
  birthYear: number;
  avatarUrl?: string;
  email?: string;
  phone?: string;
  consentToShareLivingDetails: boolean;
  childProtectionRestricted: boolean;
  parentIds: string[];
  spouseId?: string;
  bio?: string;
}

export interface FamilyBranch {
  id: string;
  name: string;
  region: string;
  privacyLevel: 'private' | 'branch-only' | 'extended-family';
  leadMemberId: string;
  description: string;
}

export interface FamilyAnnouncement {
  id: string;
  title: string;
  body: string;
  authorId: string;
  createdAt: string;
  category: 'Household' | 'Celebration' | 'Travel' | 'Urgent' | 'Education';
  sourceLanguage: string;
}

export interface ChatRoom {
  id: string;
  name: string;
  type: 'group' | 'direct' | 'discussion';
  description: string;
  participantIds: string[];
  childSafe: boolean;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  text: string;
  sourceLanguage: string;
  createdAt: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  translations?: Record<string, string>;
}

export interface FamilyTask {
  id: string;
  title: string;
  assigneeId: string;
  category: 'Household' | 'Personal' | 'Education' | 'Maintenance' | 'Errand';
  dueDate: string;
  completed: boolean;
  priority: 'normal' | 'important' | 'urgent';
  recurrence: 'Once' | 'Daily' | 'Weekly' | 'Monthly';
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  category: 'Birthday' | 'School' | 'Medical' | 'Reunion' | 'Trip' | 'Cultural' | 'Bill';
  location: string;
  organizerId: string;
  attendeeIds: string[];
  notes?: string;
}

export interface PropertyRecord {
  id: string;
  name: string;
  type: 'House' | 'Apartment' | 'Family Homestead';
  address: string;
  country: string;
  monthlyRentOrMortgage: number;
  utilitiesStatus: 'Paid' | 'Due Soon' | 'Scheduled';
  occupantIds: string[];
  inventoryCount: number;
  improvementPlan: string;
}

export interface MaintenanceRequest {
  id: string;
  propertyId: string;
  title: string;
  reportedById: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  priority: 'Low' | 'Medium' | 'High';
  createdAt: string;
}

export interface EducationRecord {
  id: string;
  studentId: string;
  schoolName: string;
  gradeOrLevel: string;
  scheduleSummary: string;
  homeworkTitle: string;
  homeworkDue: string;
  homeworkCompleted: boolean;
  parentTeacherNote: string;
  learningActivity: string;
}

export interface HealthRecord {
  id: string;
  memberId: string;
  type: 'Appointment' | 'Medication' | 'Elderly Care' | 'Fitness';
  title: string;
  schedule: string;
  providerName: string;
  notes: string;
  emergencyContact?: string;
}

export interface FinanceBudgetCategory {
  id: string;
  name: string;
  allocated: number;
  spent: number;
}

export interface FinanceTransaction {
  id: string;
  title: string;
  amount: number;
  type: 'expense' | 'contribution' | 'bill';
  category: string;
  date: string;
  memberId: string;
  isPrivate: boolean;
  status: 'Paid' | 'Pending' | 'Overdue';
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  category: 'Emergency' | 'Education' | 'Housing' | 'Family Trip' | 'Wedding';
}

export interface ProblemCase {
  id: string;
  title: string;
  category: 'Communication' | 'Finances' | 'Household Duties' | 'Parenting' | 'Extended Family';
  currentStage: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  safetyFlagged: boolean;
  safetyNote?: string;
  createdById: string;
  involvedMemberIds: string[];
  summary: string;
  perspectives: { memberId: string; statement: string; createdAt: string }[];
  possibleSolutions: string[];
  familyAgreement: string;
  actionItems: { id: string; text: string; done: boolean }[];
  evaluationNote: string;
  preventionPlan: string;
  status: 'Active' | 'Paused for Safety Support' | 'Resolved';
  updatedAt: string;
}

export interface FamilyMemory {
  id: string;
  title: string;
  date: string;
  eventType: 'Birthday' | 'Wedding' | 'Anniversary' | 'Graduation' | 'Reunion' | 'Cultural' | 'Trip';
  location: string;
  story: string;
  imageUrl?: string;
  authorId: string;
  rsvpAcceptedIds: string[];
}

export interface FormationMilestone {
  id: string;
  phase: 'Relationship & Couple Planning' | 'Marriage Preparation' | 'Household Establishment' | 'Financial Foundation' | 'Parenting Readiness';
  title: string;
  guidance: string;
  completed: boolean;
}

export interface FamilyDocument {
  id: string;
  title: string;
  category: 'Heritage' | 'Housing' | 'Education' | 'Health' | 'Financial Plan';
  updatedAt: string;
  restrictedToAdults: boolean;
  summary: string;
}

export interface FamilySpaceData {
  id: string;
  name: string;
  motto: string;
  structure: FamilyStructure;
  inviteCode: string;
  country: string;
  primaryLanguage: string;
  currency: string;
  timezone: string;
  dateFormat: DateFormatOption;
  childProtectionEnabled: boolean;
  subscriptionTier: 'Free Family' | 'Premium Family' | 'Extended Heritage';
  members: FamilyMember[];
  branches: FamilyBranch[];
  announcements: FamilyAnnouncement[];
  rooms: ChatRoom[];
  messages: ChatMessage[];
  tasks: FamilyTask[];
  events: CalendarEvent[];
  properties: PropertyRecord[];
  maintenanceRequests: MaintenanceRequest[];
  educationRecords: EducationRecord[];
  healthRecords: HealthRecord[];
  budgetCategories: FinanceBudgetCategory[];
  transactions: FinanceTransaction[];
  savingsGoals: SavingsGoal[];
  problemCases: ProblemCase[];
  memories: FamilyMemory[];
  formationMilestones: FormationMilestone[];
  documents: FamilyDocument[];
}
