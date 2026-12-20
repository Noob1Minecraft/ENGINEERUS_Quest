import type React from 'react';
import type { CanonicalUser, Language, ProfileTaxonomies, PublicProfile, UserProfile } from '../types';
import type { ProfileCompletionStep, SettingsUpdateInput } from '../profile/profileApi';
import type { ProfileCopy, ProfileFormState, ProfileLabels } from './ProfileTab';
import type { LeaderboardEntry, LeaderboardText } from './LeaderboardTab';

export type ProfileFilters = { query: string; discipline: string; skill: string; available: boolean };

/**
 * Read/act view of ProfileTab's own state for the DEV-only V12 presentation. Every field is an
 * existing state value, derived value or handler; saving, validation and sign-out stay in ProfileTab.
 */
export type ProfileController = {
  lang: Language;
  copy: ProfileCopy;
  labels: ProfileLabels;
  authenticated: boolean;
  loading: boolean;
  requireAuth: () => void;
  account: CanonicalUser | null;
  mode: 'owner' | 'discover';
  setMode: (mode: 'owner' | 'discover') => void;
  editing: boolean;
  /** Same as the legacy Edit/Cancel button: Cancel restores the saved profile and clears the error. */
  toggleEditing: () => void;
  /** Same as the legacy completion "Edit profile" link. */
  startEditing: () => void;
  taxonomies: ProfileTaxonomies | null;
  taxonomyError: string;
  saving: boolean;
  notice: string;
  error: string;
  publicError: string;
  form: ProfileFormState;
  setForm: React.Dispatch<React.SetStateAction<ProfileFormState>>;
  dirty: boolean;
  completionSteps: ProfileCompletionStep[];
  usernameError: string;
  portfolioError: string;
  avatarError: string;
  saveProfile: () => void;
  saveSettings: (update: SettingsUpdateInput) => void;
  languageOptions: Array<{ code: string; label: string }>;
  filters: ProfileFilters;
  setFilters: React.Dispatch<React.SetStateAction<ProfileFilters>>;
  runSearch: (cursor?: string) => void;
  searching: boolean;
  searchResults: PublicProfile[];
  nextCursor: string | null;
  selectedPublic: PublicProfile | null;
  closePublic: () => void;
  openPublicProfile: (id: string) => void;
  signingOut: boolean;
  signOut: () => void;
};

/** LeaderboardTab's data: the hard-coded demo rows and the current user's real counters. */
export type LeaderboardController = {
  lang: Language;
  t: LeaderboardText;
  user: UserProfile;
  /** Synthetic demonstration rows (not live standings). */
  demoEntries: readonly LeaderboardEntry[];
};
