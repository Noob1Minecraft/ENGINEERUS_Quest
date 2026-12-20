import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Check, FileText, Image as ImageIcon, Paperclip, Upload, X } from 'lucide-react';
import type { Language } from '../../../types';
import { listDocuments, uploadDocument, validateDocumentSelection, type AiDocument } from '../../../documents/documentApi';
import { listImages, uploadImage, validateImageSelection, type AiImage } from '../../../images/imageApi';
import { Alert, Button, Spinner, TabPanel, Tabs } from '../ui';
import { cx } from '../ui/utils';

type AttachmentRef = { id: string; name: string };
type Kind = 'document' | 'image';

export type AttachmentPickerV12Props = {
  lang: Language;
  disabled: boolean;
  document: AttachmentRef | null;
  images: AttachmentRef[];
  onSelectDocument: (document: AttachmentRef | null) => void;
  onSelectImages: (images: AttachmentRef[]) => void;
};

/** Same limit and accepted types as the legacy AiAttachmentPicker. */
export const MAX_IMAGES = 3;
export const DOCUMENT_ACCEPT = '.pdf,.docx,.txt,.md,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';

type Copy = {
  attach: string; attachCount: (n: number) => string; documents: string; images: string; library: string; onlyReady: string;
  upload: string; dropHint: string; docFormats: string; imgFormats: string; emptyDocs: string; emptyImages: string; loading: string;
  failed: string; retry: string; uploadFailed: string; processing: string; maxImages: string; limitReached: string; uploading: string;
  close: string; done: string; loadMore: string; pages: (n: number) => string; selectedDoc: string; selectedImages: (n: number) => string;
  nothing: string; kb: string; mb: string; select: (name: string) => string; deselect: (name: string) => string;
};

export const PICKER_COPY: Record<Language, Copy> = {
  ru: {
    attach: 'Добавить контекст', attachCount: n => `Добавить контекст, прикреплено: ${n}`, documents: 'Документ', images: 'Изображения', library: 'Частная библиотека', onlyReady: 'Показаны только обработанные файлы.',
    upload: 'Загрузить новый', dropHint: 'или перетащите файл сюда', docFormats: 'PDF, DOCX, TXT или Markdown · до 10 МБ', imgFormats: 'JPEG, PNG или WebP · до 8 МиБ',
    emptyDocs: 'Готовых документов пока нет. Загруженный файл появится после обработки.', emptyImages: 'Готовых изображений пока нет. Загруженный файл появится после обработки.', loading: 'Загрузка…',
    failed: 'Не удалось загрузить список файлов.', retry: 'Повторить', uploadFailed: 'Не удалось загрузить файл. Проверьте формат и размер.', processing: 'Файл загружен и обрабатывается. Выберите его после завершения обработки.',
    maxImages: 'К сообщению можно прикрепить не более трёх изображений.', limitReached: 'Выбрано 3 из 3. Снимите выбор, чтобы добавить другое изображение.', uploading: 'Загрузка файла…',
    close: 'Закрыть', done: 'Готово', loadMore: 'Показать ещё', pages: n => `${n} стр.`, selectedDoc: 'Документ', selectedImages: n => `Изображения: ${n}/3`, nothing: 'Ничего не выбрано',
    kb: 'КБ', mb: 'МБ', select: name => `Выбрать ${name}`, deselect: name => `Снять выбор: ${name}`,
  },
  kk: {
    attach: 'Контекст қосу', attachCount: n => `Контекст қосу, тіркелген: ${n}`, documents: 'Құжат', images: 'Суреттер', library: 'Жеке кітапхана', onlyReady: 'Тек өңделген файлдар көрсетілген.',
    upload: 'Жаңасын жүктеу', dropHint: 'немесе файлды осында сүйреңіз', docFormats: 'PDF, DOCX, TXT немесе Markdown · 10 МБ-қа дейін', imgFormats: 'JPEG, PNG немесе WebP · 8 МиБ-қа дейін',
    emptyDocs: 'Дайын құжаттар әлі жоқ. Жүктелген файл өңдеуден кейін көрінеді.', emptyImages: 'Дайын суреттер әлі жоқ. Жүктелген файл өңдеуден кейін көрінеді.', loading: 'Жүктелуде…',
    failed: 'Файлдар тізімі жүктелмеді.', retry: 'Қайталау', uploadFailed: 'Файл жүктелмеді. Форматы мен өлшемін тексеріңіз.', processing: 'Файл жүктелді және өңделуде. Өңдеу аяқталғаннан кейін таңдаңыз.',
    maxImages: 'Хабарламаға үш суреттен артық тіркеуге болмайды.', limitReached: '3-тен 3 таңдалды. Басқа сурет қосу үшін біреуін алып тастаңыз.', uploading: 'Файл жүктелуде…',
    close: 'Жабу', done: 'Дайын', loadMore: 'Тағы көрсету', pages: n => `${n} бет`, selectedDoc: 'Құжат', selectedImages: n => `Суреттер: ${n}/3`, nothing: 'Ештеңе таңдалмаған',
    kb: 'КБ', mb: 'МБ', select: name => `Таңдау: ${name}`, deselect: name => `Таңдауды алу: ${name}`,
  },
  en: {
    attach: 'Add context', attachCount: n => `Add context, attached: ${n}`, documents: 'Document', images: 'Images', library: 'Private library', onlyReady: 'Only processed files are shown.',
    upload: 'Upload new', dropHint: 'or drop a file here', docFormats: 'PDF, DOCX, TXT or Markdown · up to 10 MB', imgFormats: 'JPEG, PNG or WebP · up to 8 MiB',
    emptyDocs: 'No ready documents yet. An uploaded file appears after processing.', emptyImages: 'No ready images yet. An uploaded file appears after processing.', loading: 'Loading…',
    failed: 'The file list could not be loaded.', retry: 'Retry', uploadFailed: 'The file could not be uploaded. Check its format and size.', processing: 'The file was uploaded and is processing. Select it after processing completes.',
    maxImages: 'Up to three images can be attached to one message.', limitReached: '3 of 3 selected. Deselect one to add another image.', uploading: 'Uploading file…',
    close: 'Close', done: 'Done', loadMore: 'Show more', pages: n => `${n} pp.`, selectedDoc: 'Document', selectedImages: n => `Images: ${n}/3`, nothing: 'Nothing selected',
    kb: 'KB', mb: 'MB', select: name => `Select ${name}`, deselect: name => `Deselect ${name}`,
  },
};

const LOCALE = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' } as const;

export function formatBytes(bytes: number, t: Pick<Copy, 'kb' | 'mb'>, lang: Language): string {
  const number = (value: number, digits: number) => value.toLocaleString(LOCALE[lang], { maximumFractionDigits: digits });
  if (bytes >= 1_000_000) return `${number(bytes / 1_000_000, 1)} ${t.mb}`;
  return `${number(Math.max(1, Math.round(bytes / 1000)), 0)} ${t.kb}`;
}

function formatDate(value: string, lang: Language): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  if (lang === 'kk') return `${date.getDate()} ${['қаң.', 'ақп.', 'нау.', 'сәу.', 'мам.', 'мау.', 'шіл.', 'там.', 'қыр.', 'қаз.', 'қар.', 'жел.'][date.getMonth()]}`;
  return date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short' });
}

const DOC_LABEL: Record<AiDocument['file_type'], string> = { pdf: 'PDF', docx: 'DOCX', txt: 'TXT', markdown: 'MD' };
const IMG_LABEL: Record<string, string> = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WEBP' };

type Uploading = { kind: Kind; name: string; size: number; previewUrl: string | null };
type Notice = { tone: 'danger' | 'info' | 'warning'; text: string; retry?: Kind };

/**
 * V12 attachment picker. Same props, endpoints and rules as the legacy AiAttachmentPicker
 * (ready files only, at most three images, choosing a document closes the picker, "processing"
 * uploads are not attached). Presentation and states are new; nothing is sent to the AI here.
 * Previews are metadata from the existing API, plus a local in-browser thumbnail of a file
 * while it uploads (no server preview endpoint exists).
 */
export function AttachmentPickerV12({ lang, disabled, document: selectedDocument, images, onSelectDocument, onSelectImages }: AttachmentPickerV12Props) {
  const t = PICKER_COPY[lang];
  const baseId = useId().replace(/:/g, '');
  const tabsId = `${baseId}-tabs`;
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Kind>('document');
  const [documents, setDocuments] = useState<AiDocument[] | null>(null);
  const [library, setLibrary] = useState<AiImage[] | null>(null);
  const [imageCursor, setImageCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [uploading, setUploading] = useState<Uploading | null>(null);
  const [dragging, setDragging] = useState(false);
  const [anchor, setAnchor] = useState<React.CSSProperties>({});
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const documentInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const attached = (selectedDocument ? 1 : 0) + images.length;

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setDragging(false);
    if (restoreFocus) window.setTimeout(() => trigger.current?.focus(), 0);
  }, []);

  const load = useCallback(async (kind: Kind) => {
    setLoading(true);
    setNotice(null);
    try {
      if (kind === 'document') setDocuments((await listDocuments()).filter(item => item.status === 'ready'));
      else {
        const page = await listImages();
        setLibrary(page.items.filter(item => item.status === 'ready'));
        setImageCursor(page.next_cursor);
      }
    } catch {
      setNotice({ tone: 'danger', text: t.failed, retry: kind });
    } finally {
      setLoading(false);
    }
  }, [t.failed]);

  // Fresh list each time the picker opens or the tab changes (status can change between opens).
  useEffect(() => { if (open) void load(tab); }, [open, tab, load]);

  // Fixed position above the trigger, so the scrolling Tutor workspace never clips the panel.
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(400, window.innerWidth - 24);
      setAnchor({
        left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
        bottom: window.innerHeight - rect.top + 8,
        width,
        maxHeight: Math.max(280, rect.top - 80),
      });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);

  // Escape closes and returns focus; a pointer press outside closes (as the legacy picker).
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); close(true); } };
    const onDown = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) close(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    window.setTimeout(() => panel.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(), 0);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open, close]);

  async function loadMoreImages() {
    if (!imageCursor) return;
    setLoadingMore(true);
    try {
      const page = await listImages(imageCursor);
      setLibrary(current => [...(current ?? []), ...page.items.filter(item => item.status === 'ready')]);
      setImageCursor(page.next_cursor);
    } catch {
      setNotice({ tone: 'danger', text: t.failed, retry: 'image' });
    } finally {
      setLoadingMore(false);
    }
  }

  async function upload(kind: Kind, file?: File | null) {
    if (!file) return;
    if (kind === 'image' && images.length >= MAX_IMAGES) { setNotice({ tone: 'warning', text: t.maxImages }); return; }
    // Existing client validators (same limits the Documents and Images sections use).
    const invalid = kind === 'document' ? validateDocumentSelection(file, lang) : validateImageSelection(file, lang);
    if (invalid) { setNotice({ tone: 'danger', text: invalid }); return; }
    const previewUrl = kind === 'image' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : null;
    setUploading({ kind, name: file.name, size: file.size, previewUrl });
    setNotice(null);
    try {
      if (kind === 'document') {
        const result = await uploadDocument(file);
        if (result.status === 'ready') {
          onSelectDocument({ id: result.id, name: result.original_filename });
          setDocuments(current => [result, ...(current ?? []).filter(item => item.id !== result.id)]);
        } else setNotice({ tone: 'info', text: t.processing });
      } else {
        const result = await uploadImage(file);
        if (result.status === 'ready') {
          onSelectImages([...images, { id: result.id, name: result.original_filename }].slice(0, MAX_IMAGES));
          setLibrary(current => [result, ...(current ?? []).filter(item => item.id !== result.id)]);
        } else setNotice({ tone: 'info', text: t.processing });
      }
    } catch {
      setNotice({ tone: 'danger', text: t.uploadFailed });
    } finally {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setUploading(null);
      if (documentInput.current) documentInput.current.value = '';
      if (imageInput.current) imageInput.current.value = '';
    }
  }

  const chooseDocument = (item: AiDocument, selected: boolean) => {
    onSelectDocument(selected ? null : { id: item.id, name: item.original_filename });
    close(true);
  };
  const toggleImage = (item: AiImage, selected: boolean) => {
    onSelectImages(selected ? images.filter(image => image.id !== item.id) : [...images, { id: item.id, name: item.original_filename }]);
  };

  const dropProps = (kind: Kind) => ({
    onDragOver: (event: React.DragEvent) => { event.preventDefault(); setDragging(true); },
    onDragLeave: () => setDragging(false),
    onDrop: (event: React.DragEvent) => { event.preventDefault(); setDragging(false); void upload(kind, event.dataTransfer.files?.[0]); },
  });

  const renderUploadZone = (kind: Kind) => (
    <div className={cx('v12-picker__drop', dragging && 'v12-picker__drop--over')} {...dropProps(kind)}>
      <Button
        variant="secondary"
        size="sm"
        leadingIcon={<Upload />}
        disabled={Boolean(uploading) || (kind === 'image' && images.length >= MAX_IMAGES)}
        onClick={() => (kind === 'document' ? documentInput : imageInput).current?.click()}
        aria-describedby={`${baseId}-${kind}-formats`}
      >
        {t.upload}
      </Button>
      <span className="v12-picker__drop-text"><span className="v12-picker__drop-hint">{t.dropHint}</span><span id={`${baseId}-${kind}-formats`}>{kind === 'document' ? t.docFormats : t.imgFormats}</span></span>
    </div>
  );

  const renderUploading = () => uploading && (
    <div className="v12-picker__uploading" role="status">
      <span className="v12-picker__thumb v12-picker__thumb--live" aria-hidden="true">
        {uploading.previewUrl ? <img src={uploading.previewUrl} alt="" /> : uploading.kind === 'document' ? <FileText /> : <ImageIcon />}
      </span>
      <span className="v12-picker__item-text">
        <span className="v12-picker__item-name">{uploading.name}</span>
        <span className="v12-picker__item-meta">{t.uploading} · {formatBytes(uploading.size, t, lang)}</span>
        <span className="v12-picker__bar" aria-hidden="true"><i /></span>
      </span>
    </div>
  );

  const renderList = (kind: Kind) => {
    const items = kind === 'document' ? documents : library;
    if (loading && !items) {
      return <div className="v12-picker__skeleton" role="status" aria-label={t.loading}><i /><i /><i /></div>;
    }
    if (loading) return <p className="v12-picker__status" role="status"><Spinner size="sm" />{t.loading}</p>;
    if (!items) return null;
    if (items.length === 0) return <p className="v12-picker__empty">{kind === 'document' ? t.emptyDocs : t.emptyImages}</p>;
    const atLimit = kind === 'image' && images.length >= MAX_IMAGES;
    return (
      <>
        {atLimit && <p className="v12-picker__limit" role="status">{t.limitReached}</p>}
        <ul className="v12-picker__list" role="list" aria-label={t.library}>
          {items.map(item => {
            const name = item.original_filename;
            const selected = kind === 'document' ? selectedDocument?.id === item.id : images.some(image => image.id === item.id);
            const blocked = kind === 'image' && !selected && atLimit;
            const doc = kind === 'document' ? item as AiDocument : null;
            const img = kind === 'image' ? item as AiImage : null;
            const meta = doc
              ? [DOC_LABEL[doc.file_type] ?? doc.file_type.toUpperCase(), formatBytes(doc.size_bytes, t, lang), doc.page_count ? t.pages(doc.page_count) : null, formatDate(doc.created_at, lang)]
              : [IMG_LABEL[img!.mime_type] ?? 'IMG', img!.width && img!.height ? `${img!.width}×${img!.height}` : null, formatBytes(img!.size_bytes, t, lang), formatDate(img!.created_at, lang)];
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={cx('v12-picker__item', selected && 'v12-picker__item--selected')}
                  aria-pressed={selected}
                  aria-label={selected ? t.deselect(name) : t.select(name)}
                  aria-describedby={`${baseId}-meta-${item.id}`}
                  disabled={blocked}
                  onClick={() => (doc ? chooseDocument(doc, selected) : toggleImage(img!, selected))}
                >
                  <span className={cx('v12-picker__thumb', img && 'v12-picker__thumb--image')} aria-hidden="true">
                    {doc ? <FileText /> : <ImageIcon />}
                  </span>
                  <span className="v12-picker__item-text">
                    <span className="v12-picker__item-name" title={name}>{name}</span>
                    <span className="v12-picker__item-meta" id={`${baseId}-meta-${item.id}`}>{meta.filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="v12-picker__check" aria-hidden="true">{selected && <Check />}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {kind === 'image' && imageCursor && (
          <Button variant="ghost" size="sm" fullWidth loading={loadingMore} onClick={() => void loadMoreImages()}>{loadingMore ? t.loading : t.loadMore}</Button>
        )}
      </>
    );
  };

  return (
    <div className={cx('v12-picker', open && 'v12-picker--open')} ref={root}>
      <input ref={documentInput} tabIndex={-1} aria-hidden="true" className="v12-visually-hidden" type="file" accept={DOCUMENT_ACCEPT} onChange={event => void upload('document', event.target.files?.[0])} />
      <input ref={imageInput} tabIndex={-1} aria-hidden="true" className="v12-visually-hidden" type="file" accept={IMAGE_ACCEPT} onChange={event => void upload('image', event.target.files?.[0])} />
      <button
        ref={trigger}
        type="button"
        className="v12-picker__trigger"
        aria-label={attached ? t.attachCount(attached) : t.attach}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? `${baseId}-panel` : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : (setNotice(null), setOpen(true)))}
      >
        <Paperclip aria-hidden="true" />
        {attached > 0 && <span className="v12-picker__count" aria-hidden="true">{attached}</span>}
      </button>
      {open && (
        <>
          <div className="v12-picker__scrim" aria-hidden="true" onClick={() => close(true)} />
          <div ref={panel} id={`${baseId}-panel`} className="v12-root v12-picker__panel" role="dialog" aria-labelledby={`${baseId}-title`} style={anchor}>
            <header className="v12-picker__head">
              <h2 className="v12-picker__title" id={`${baseId}-title`}><Paperclip aria-hidden="true" />{t.attach}</h2>
              <button type="button" className="v12-picker__close" aria-label={t.close} onClick={() => close(true)}><X aria-hidden="true" /></button>
            </header>
            <Tabs
              id={tabsId}
              label={t.attach}
              value={tab}
              onValueChange={value => { setNotice(null); setTab(value as Kind); }}
              items={[
                { id: 'document', label: t.documents, icon: <FileText />, ...(selectedDocument ? { count: 1 } : {}) },
                { id: 'image', label: t.images, icon: <ImageIcon />, ...(images.length ? { count: images.length } : {}) },
              ]}
            />
            {(['document', 'image'] as Kind[]).map(kind => (
              <TabPanel key={kind} tabsId={tabsId} item={kind} value={tab} className="v12-picker__body">
                {renderUploadZone(kind)}
                {uploading?.kind === kind && renderUploading()}
                {notice && (
                  <Alert tone={notice.tone} live className="v12-picker__notice" action={notice.retry ? <Button size="sm" variant="secondary" onClick={() => void load(notice.retry!)}>{t.retry}</Button> : undefined}>
                    {notice.text}
                  </Alert>
                )}
                <p className="v12-picker__section">{t.library}<span> · {t.onlyReady}</span></p>
                {renderList(kind)}
              </TabPanel>
            ))}
            <footer className="v12-picker__foot">
              <p className="v12-picker__summary" aria-live="polite">
                {attached === 0 ? t.nothing : [selectedDocument ? `${t.selectedDoc}: ${selectedDocument.name}` : null, images.length ? t.selectedImages(images.length) : null].filter(Boolean).join(' · ')}
              </p>
              <Button size="sm" variant="primary" onClick={() => close(true)}>{t.done}</Button>
            </footer>
          </div>
        </>
      )}
    </div>
  );
}
