export type SubscriptionPlan = 'free' | 'pro' | 'studio';

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  defaultCanvasSize: { width: number; height: number };
  autosaveEnabled: boolean;
  defaultBrush: string;
  defaultExportFormat: 'png' | 'jpeg' | 'webp' | 'pdf';
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  createdAt: number;
  updatedAt: number;
  preferences: UserPreferences;
  subscriptionPlan: SubscriptionPlan;
  lastLoginAt: number;
}

export const defaultPreferences: UserPreferences = {
  theme: 'system',
  language: 'en',
  defaultCanvasSize: { width: 2048, height: 2048 },
  autosaveEnabled: true,
  defaultBrush: 'pencil',
  defaultExportFormat: 'png',
};
