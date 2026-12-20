import type React from 'react';
import type { AdminFeedback, AdminFeedbackStatus, AdminSummary, AdminUserSearchResult } from '../admin/adminApi';
import type { Language } from '../types';
import type { AdminCopy } from './AdminTab';

/**
 * Read/act view of AdminTab's own state for the DEV-only V12 presentation. AdminTab is mounted only after
 * App's server-backed access check succeeded; every request below is still authorized by the server.
 */
export type AdminController = {
  lang: Language;
  copy: AdminCopy;
  currentUserId: string;
  section: 'feedback' | 'admins';
  setSection: (section: 'feedback' | 'admins') => void;
  status: 'loading' | 'ready' | 'error';
  reload: () => void;
  feedback: AdminFeedback[];
  selectedFeedbackId: string | null;
  selectFeedback: (id: string) => void;
  selectedFeedback: AdminFeedback | null;
  changeFeedbackStatus: (item: AdminFeedback, status: AdminFeedbackStatus) => void;
  admins: AdminSummary[];
  query: string;
  setQuery: (value: string) => void;
  results: AdminUserSearchResult[];
  searching: boolean;
  search: (event: React.FormEvent) => void;
  promote: (userId: string) => void;
  /** Revokes WITHOUT asking: the caller must already have obtained explicit confirmation (V12 dialog). */
  revokeConfirmed: (userId: string) => void;
  busyId: string | null;
  actionError: string | null;
  notice: string | null;
};

/** States of App's existing access gate, presented by the V12 AdminGate slot (it never grants access). */
export type AdminGateState = 'guest' | 'loading' | 'error' | 'denied';
