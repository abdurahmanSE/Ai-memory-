export type AiStatus = 'pending' | 'ready' | 'failed' | 'skipped';

export type MemoryCategory = 'شخصي' | 'سفر' | 'عمل' | 'عائلة' | 'دراسة' | 'أخرى';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  bio: string;
  themePreference: ThemePreference;
  defaultAutoOrganize: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface MemoryRecord {
  id: string;
  userId: string;
  title: string;
  description: string;
  memoryDate: string; // YYYY-MM-DD
  category: MemoryCategory;
  location: string;
  isFavorite: boolean;
  imageUrl: string;
  audioUrl?: string;
  aiSummary: string;
  aiMood: string;
  keywords: string[];
  aiStatus: AiStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface MemoryFormValues {
  title: string;
  description: string;
  memoryDate: string;
  category: MemoryCategory;
  location: string;
  isFavorite: boolean;
  imageUrl: string;
  audioUrl?: string;
  autoOrganize: boolean;
}

export interface MemoryValidationErrors {
  title?: string;
  description?: string;
  memoryDate?: string;
  category?: string;
  location?: string;
  image?: string;
}

export interface AiOrganizeResponse {
  aiSummary: string;
  aiMood: string;
  keywords: string[];
  suggestedCategory: MemoryCategory;
}

export interface AiDescribeImageResponse {
  description: string;
  suggestedTitle: string;
  suggestedCategory: MemoryCategory;
  aiMood: string;
  keywords: string[];
}

export interface SmartSearchMatch {
  memoryId: string;
  reason: string;
}

export interface SmartSearchResponse {
  found: boolean;
  answer: string;
  matches: SmartSearchMatch[];
}

export interface MemoryRecapHighlight {
  memoryId: string;
  note: string;
}

export interface MemoryRecapResponse {
  available: boolean;
  summary: string;
  themes: string[];
  highlights: MemoryRecapHighlight[];
}
