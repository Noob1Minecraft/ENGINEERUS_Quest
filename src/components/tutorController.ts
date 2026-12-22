import type { RefObject } from 'react';
import type { ChatMessage, ChatSession, Language, SavedNote, UserProfile } from '../types';

/**
 * Read/act surface of the existing AI Tutor state owner (AIAssistantTab).
 * It exposes the component's own state and handlers so an alternative
 * presentation (V12, DEV-only) can render them. It adds no behaviour:
 * every function below calls the unchanged AIAssistantTab handler.
 */
export type TutorController = {
  lang: Language;
  user: UserProfile;
  authenticatedUserId: string | null;

  /** Module ids in the original switcher order. */
  modules: string[];
  moduleInfo: (id: string) => { label: string; description: string };
  selectedModule: string;
  selectModule: (id: string) => void;
  presets: string[];

  activeSubView: 'chat' | 'saved';
  setActiveSubView: (view: 'chat' | 'saved') => void;
  isFullscreen: boolean;
  setIsFullscreen: (value: boolean) => void;

  sessions: ChatSession[];
  activeSession: ChatSession | undefined;
  activeSessionId: string;
  selectSession: (session: ChatSession) => void;
  createChat: () => Promise<void>;
  hasOlderSessions: boolean;
  loadingOlderSessions: boolean;
  loadOlderSessions: () => Promise<void>;

  messages: ChatMessage[];
  hasOlderMessages: boolean;
  loadingMessages: boolean;
  loadOlderMessages: () => Promise<void>;
  translateMsgText: (text: string, id: string) => string;
  translateSessionTitle: (title: string) => string;

  loading: boolean;
  persistenceError: string | null;
  canRetry: boolean;
  retry: () => void;

  promptText: string;
  setPromptText: (value: string) => void;
  send: (text?: string) => void;

  copiedId: string | null;
  copyText: (text: string, id: string) => void;
  isSaved: (message: ChatMessage) => boolean;
  toggleSave: (message: ChatMessage) => void;

  rename: { target: ChatSession | null; open: (session: ChatSession) => void; title: string; setTitle: (value: string) => void; submit: () => void };
  remove: { target: ChatSession | null; open: (session: ChatSession) => void; confirm: () => void };
  closeManagement: () => void;
  mutationPending: boolean;

  savedNotes: SavedNote[];
  filteredSavedNotes: SavedNote[];
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  savedFilterModule: string;
  setSavedFilterModule: (value: string) => void;
  deleteSavedNote: (id: string) => void;
  clearSavedNotes: () => void;
  /** Clears without asking; the caller must have confirmed (V12 confirmation dialog). */
  clearSavedNotesConfirmed: () => void;
  /** Legacy confirmation question for clearing all saved solutions. */
  clearSavedNotesPrompt: string;
  downloadNote: (note: SavedNote) => void;

  documentContext: { id: string; name: string } | null;
  imageContext: Array<{ id: string; name: string }>;
  selectDocument: (document: { id: string; name: string } | null) => void;
  selectImages: (images: Array<{ id: string; name: string }>) => void;
  removeDocument: () => void;
  removeImage: (id: string) => void;

  /** Refs used by the existing auto-scroll effect; attach them to the transcript and its end marker. */
  transcriptRef: RefObject<HTMLDivElement | null>;
  messagesEndRef: RefObject<HTMLDivElement | null>;
};
