import type { Language } from '../types';
import type { AiDocument } from '../documents/documentApi';
import type { AiImage } from '../images/imageApi';
import type { DocumentsCopy } from './DocumentsTab';
import type { ImagesCopy } from './ImagesPanel';

/**
 * Read/act view of DocumentsTab's own state for an alternative (V12, DEV-only) presentation.
 * Every field is an existing state value or handler; nothing here adds behaviour.
 */
export type DocumentsController = {
  lang: Language;
  copy: DocumentsCopy;
  authenticated: boolean;
  requireAuth: () => void;
  accept: string;
  documents: AiDocument[];
  loading: boolean;
  uploading: boolean;
  error: string | null;
  listFailed: boolean;
  notice: string | null;
  reload: () => void;
  upload: (file: File | undefined) => void;
  useWithTutor: (document: AiDocument) => void;
  pendingDelete: AiDocument | null;
  deleting: boolean;
  requestDelete: (document: AiDocument) => void;
  cancelDelete: () => void;
  confirmDelete: () => void;
};

/** Read/act view of ImagesPanel's own state (selection, paging, upload, delete). */
export type ImagesController = {
  lang: Language;
  copy: ImagesCopy;
  accept: string;
  images: AiImage[];
  selected: string[];
  selectedImages: AiImage[];
  toggle: (image: AiImage) => void;
  useSelectedWithTutor: () => void;
  hasMore: boolean;
  loadMore: () => void;
  loading: boolean;
  loadingMore: boolean;
  uploading: boolean;
  error: string | null;
  listFailed: boolean;
  notice: string | null;
  reload: () => void;
  upload: (file: File | undefined) => void;
  pendingDelete: AiImage | null;
  deleting: boolean;
  requestDelete: (image: AiImage) => void;
  cancelDelete: () => void;
  confirmDelete: () => void;
};
