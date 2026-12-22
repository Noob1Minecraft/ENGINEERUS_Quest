import type React from 'react';
import type { BetaFeedbackInput } from '../beta/betaApi';
import type { Language } from '../types';

/**
 * Read/act view of AuthModal's own state for the DEV-only V12 presentation. Every handler is the
 * legacy one (Supabase calls, error mapping, closing rules); V12 only renders it.
 */
export type AuthController = {
  lang: Language;
  open: boolean;
  close: () => void;
  /** Supabase Auth is configured in this environment (otherwise submit and Google stay disabled). */
  configured: boolean;
  /** The signed-in user, when the dialog is opened while a session exists. */
  user: { email: string | null } | null;
  isRegister: boolean;
  setIsRegister: (value: boolean) => void;
  email: string;
  setEmail: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  username: string;
  setUsername: (value: string) => void;
  errorMsg: string | null;
  infoMsg: string | null;
  submitting: boolean;
  submit: (event: React.FormEvent) => void;
  signInWithGoogle: () => void;
  signOut: () => void;
  /** Legacy button labels (TRANSLATIONS loginBtn / registerBtn). */
  loginLabel: string;
  registerLabel: string;
};

export type FeedbackCategory = BetaFeedbackInput['category'];
export type FeedbackArea = BetaFeedbackInput['product_area'];

/** Read/act view of BetaFeedbackModal's own state and copy. */
export type FeedbackController = {
  lang: Language;
  open: boolean;
  close: () => void;
  title: string;
  closeLabel: string;
  warning: string;
  categoryLabels: Record<FeedbackCategory, string>;
  productArea: FeedbackArea;
  productAreaLabel: string;
  category: FeedbackCategory;
  setCategory: (value: FeedbackCategory) => void;
  rating: number;
  setRating: (value: number) => void;
  message: string;
  setMessage: (value: string) => void;
  state: 'idle' | 'saving' | 'success' | 'error';
  submit: (event: React.FormEvent) => void;
};

/** Props given to a V12 error fallback by RootErrorBoundary (no error details are ever passed). */
export type ErrorFallbackProps = { language: Language; title: string; help: string; reload: string; onReload: () => void };
