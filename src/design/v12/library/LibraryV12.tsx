import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle, Bot, Check, FileText, Image as ImageIcon, LayoutGrid, List as ListIcon, Loader2, LockKeyhole, Paperclip, RefreshCw,
  ShieldCheck, Trash2, Upload,
} from 'lucide-react';
import type { LibraryChromeProps, LibraryImagesChromeProps } from '../../../components/applicationChrome';
import type { DocumentsController, ImagesController } from '../../../components/libraryController';
import type { AiDocument } from '../../../documents/documentApi';
import type { AiImage } from '../../../images/imageApi';
import type { Language } from '../../../types';
import { Alert, Badge, Button, Dialog, EmptyState, PageHeader, ProgressBar, SegmentedControl } from '../ui';
import { cx } from '../ui/utils';
import { LIBRARY_COPY, type LibraryCopy } from './libraryCopy';

/** Server limits, as stated by the existing copy and enforced by the API (20 documents, 30 images). */
export const MAX_DOCUMENTS = 20;
export const MAX_IMAGES = 30;

const LOCALE: Record<Language, string> = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' };
const KK_MONTHS = ['қаң.', 'ақп.', 'нау.', 'сәу.', 'мам.', 'мау.', 'шіл.', 'там.', 'қыр.', 'қаз.', 'қар.', 'жел.'];

export function formatSize(bytes: number, lang: Language): string {
  const unit = lang === 'en' ? { kb: 'KB', mb: 'MB' } : { kb: 'КБ', mb: 'МБ' };
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} ${unit.kb}`;
  return `${(bytes / (1024 * 1024)).toLocaleString(LOCALE[lang], { maximumFractionDigits: 1 })} ${unit.mb}`;
}

export function formatDay(value: string, lang: Language): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  if (lang === 'kk') return `${date.getDate()} ${KK_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  return date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' });
}

export type StatusKind = 'ready' | 'processing' | 'failed';
/** Same mapping as the legacy DocumentsTab / ImagesPanel (uploaded counts as processing). */
export function documentStatus(document: AiDocument, copy: DocumentsController['copy']): { kind: StatusKind; label: string } {
  if (document.status === 'ready') return { kind: 'ready', label: copy.ready };
  if (document.status === 'failed') return { kind: 'failed', label: document.issue === 'ocr_required' ? copy.ocr : copy.failed };
  return { kind: 'processing', label: document.status === 'uploaded' ? copy.uploaded : copy.processing };
}
export function imageStatus(image: AiImage, copy: ImagesController['copy']): { kind: StatusKind; label: string } {
  if (image.status === 'ready') return { kind: 'ready', label: copy.ready };
  if (image.status === 'failed') return { kind: 'failed', label: copy.failed };
  return { kind: 'processing', label: copy.processing };
}

function StatusBadge({ kind, label }: { kind: StatusKind; label: string }) {
  return (
    <Badge size="sm" tone={kind === 'ready' ? 'success' : kind === 'failed' ? 'danger' : 'warning'} icon={kind === 'processing' ? <Loader2 className="v12-files__spin" /> : kind === 'ready' ? <Check /> : <AlertCircle />}>
      {label}
    </Badge>
  );
}

/** Upload zone shared by both sections: button + drag and drop, both calling the existing upload handler. */
function UploadZone({ accept, label, hint, uploading, uploadingName, onFile, l }: {
  accept: string; label: string; hint: string; uploading: boolean; uploadingName: string | null; onFile: (file: File | undefined) => void; l: LibraryCopy;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const id = React.useId();
  return (
    <div
      className={cx('v12-files__drop', over && 'v12-files__drop--over', uploading && 'v12-files__drop--busy')}
      onDragOver={event => { event.preventDefault(); if (!uploading) setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={event => { event.preventDefault(); setOver(false); if (!uploading) onFile(event.dataTransfer.files?.[0]); }}
    >
      <input ref={input} tabIndex={-1} aria-hidden="true" className="v12-visually-hidden" type="file" accept={accept} onChange={event => { onFile(event.target.files?.[0]); event.target.value = ''; }} />
      <span className="v12-files__drop-icon" aria-hidden="true">{uploading ? <Loader2 className="v12-files__spin" /> : <Upload />}</span>
      <span className="v12-files__drop-text">
        <span className="v12-files__drop-title" aria-live="polite">{uploading ? (uploadingName ? l.uploadingFile(uploadingName) : '…') : over ? l.dropActive : l.dropHint}</span>
        <span className="v12-files__drop-hint" id={`${id}-hint`}>{hint}</span>
      </span>
      <Button variant="primary" leadingIcon={<Upload />} loading={uploading} disabled={uploading} onClick={() => input.current?.click()} aria-describedby={`${id}-hint`}>{label}</Button>
    </div>
  );
}

/** Notices exactly as the legacy owners set them: success (status) and error (alert, Retry when the list failed). */
function Notices({ notice, error, listFailed, retry, retryLabel }: { notice: string | null; error: string | null; listFailed: boolean; retry: () => void; retryLabel: string }) {
  return (
    <>
      {notice && <Alert tone="success" live className="v12-files__notice">{notice}</Alert>}
      {error && <Alert tone="danger" live className="v12-files__notice" action={listFailed ? <Button size="sm" variant="secondary" leadingIcon={<RefreshCw />} onClick={retry}>{retryLabel}</Button> : undefined}>{error}</Alert>}
    </>
  );
}

/** Focus target after a confirmed delete: the next item, else the previous, else the upload button. */
function useFocusAfterDelete<T extends { id: string }>(items: T[], pending: T | null, root: React.RefObject<HTMLElement | null>, selector: string) {
  const removed = useRef<{ id: string; index: number } | null>(null);
  useEffect(() => { if (pending) removed.current = { id: pending.id, index: items.findIndex(item => item.id === pending.id) }; }, [pending, items]);
  useEffect(() => {
    const target = removed.current;
    if (!target || pending || items.some(item => item.id === target.id)) return;
    removed.current = null;
    window.setTimeout(() => {
      const nodes = root.current ? [...root.current.querySelectorAll<HTMLElement>(selector)] : [];
      (nodes[Math.min(target.index, nodes.length - 1)] ?? root.current?.querySelector<HTMLElement>('.v12-files__drop .v12-button'))?.focus();
    }, 0);
  }, [items, pending, root, selector]);
}

/* =============================================================== page */

/** V12 Documents & Images. State and actions belong to DocumentsTab / ImagesPanel (controllers). */
export function LibraryV12({ controller: c, images }: LibraryChromeProps) {
  const l = LIBRARY_COPY[c.lang];
  const [section, setSection] = useState<'documents' | 'images'>('documents');
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  if (!c.authenticated) {
    return (
      <div className="v12-root v12-page v12-files">
        <PageHeader title={c.copy.title} description={c.copy.subtitle} />
        <section className="v12-files__guest" aria-labelledby="v12-files-guest">
          <EmptyState
            icon={<LockKeyhole />}
            title={<span id="v12-files-guest">{l.guestTitle}</span>}
            description={c.copy.login}
            actions={<Button variant="primary" onClick={c.requireAuth}>{c.copy.signIn}</Button>}
          />
        </section>
      </div>
    );
  }
  const sections = [
    { id: 'documents' as const, label: l.documentsTab, icon: <FileText />, count: c.loading ? undefined : c.documents.length },
    { id: 'images' as const, label: l.imagesTab, icon: <ImageIcon /> },
  ];
  return (
    <div className="v12-root v12-page v12-files">
      <PageHeader
        title={c.copy.title}
        description={c.copy.subtitle}
      />
      <p className="v12-files__private"><LockKeyhole aria-hidden="true" />{c.copy.private}</p>

      {/* Both panels stay mounted (hidden attribute), so ImagesPanel keeps its selection and pages. */}
      <div className="v12-tabs v12-files__tabs" role="tablist" aria-label={l.sections}>
        {sections.map((item, index) => (
          <button
            key={item.id}
            ref={element => { tabs.current[index] = element; }}
            type="button"
            role="tab"
            id={`v12-files-tab-${item.id}`}
            aria-selected={section === item.id}
            aria-controls={`v12-files-panel-${item.id}`}
            tabIndex={section === item.id ? 0 : -1}
            className="v12-tab"
            onClick={() => setSection(item.id)}
            onKeyDown={event => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? sections.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + sections.length) % sections.length;
              setSection(sections[next].id);
              tabs.current[next]?.focus();
            }}
          >
            <span aria-hidden="true" className="v12-tab__icon">{item.icon}</span><span>{item.label}</span>
            {item.count !== undefined && <span className="v12-tab__count v12-numeric">{item.count}</span>}
          </button>
        ))}
      </div>

      <div id="v12-files-panel-documents" role="tabpanel" aria-labelledby="v12-files-tab-documents" hidden={section !== 'documents'}>
        <DocumentsSection c={c} l={l} />
      </div>
      <div id="v12-files-panel-images" role="tabpanel" aria-labelledby="v12-files-tab-images" hidden={section !== 'images'}>
        {images}
      </div>
    </div>
  );
}

/* =========================================================== documents */

function DocumentsSection({ c, l }: { c: DocumentsController; l: LibraryCopy }) {
  const root = useRef<HTMLElement>(null);
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  useEffect(() => { if (!c.uploading) setUploadingName(null); }, [c.uploading]);
  useFocusAfterDelete(c.documents, c.pendingDelete, root, '.v12-doc__name-text');
  const statuses = c.documents.map(document => documentStatus(document, c.copy).kind);
  const count = (kind: StatusKind) => statuses.filter(status => status === kind).length;
  const processing = count('processing');
  const upload = (file: File | undefined) => { if (file) setUploadingName(file.name); c.upload(file); };

  return (
    <section ref={root} className="v12-files__section" aria-labelledby="v12-docs-title">
      <header className="v12-files__head">
        <div>
          <h2 className="v12-files__title" id="v12-docs-title">{c.copy.documents}</h2>
        </div>
        <div className="v12-files__meter">
          <ProgressBar value={c.documents.length} max={MAX_DOCUMENTS} label={l.meterLabel} valueText={l.libraryMeter(c.documents.length, MAX_DOCUMENTS)} size="sm" />
        </div>
      </header>

      <UploadZone accept={c.accept} label={c.copy.upload} hint={c.copy.documentHint} uploading={c.uploading} uploadingName={uploadingName} onFile={upload} l={l} />
      <p className="v12-files__safety"><ShieldCheck aria-hidden="true" />{c.copy.safety}</p>
      <Notices notice={c.notice} error={c.error} listFailed={c.listFailed} retry={c.reload} retryLabel={c.copy.retry} />

      {c.loading
        ? <div className="v12-files__skeleton" role="status" aria-label={c.copy.loading}><i /><i /><i /></div>
        : c.documents.length === 0
          ? (
            !c.listFailed && (
              <div className="v12-files__empty">
                <EmptyState icon={<FileText />} title={c.copy.emptyTitle} description={c.copy.empty} />
              </div>
            )
          )
          : (
            <>
              <div className="v12-files__summary">
                <p className="v12-numeric">{l.summary(count('ready'), processing, count('failed'))}</p>
                {processing > 0 && (
                  <p className="v12-files__processing">
                    <span>{l.processingNote}</span>
                    <Button size="sm" variant="ghost" leadingIcon={<RefreshCw />} onClick={c.reload}>{l.refresh}</Button>
                  </p>
                )}
              </div>
              <div className="v12-files__table-wrap">
              <table className="v12-doc-table">
                <caption className="v12-visually-hidden">{c.copy.documents}</caption>
                <thead>
                  <tr>
                    <th scope="col">{c.copy.name}</th>
                    <th scope="col">{c.copy.type}</th>
                    <th scope="col">{c.copy.size}</th>
                    <th scope="col">{c.copy.updated}</th>
                    <th scope="col">{c.copy.status}</th>
                    <th scope="col"><span className="v12-visually-hidden">{c.copy.actions}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {c.documents.map(document => <DocumentRow key={document.id} c={c} l={l} document={document} />)}
                </tbody>
              </table>
              </div>
            </>
          )}

      <Dialog
        className="v12-root"
        open={Boolean(c.pendingDelete)}
        onClose={() => { if (!c.deleting) c.cancelDelete(); }}
        title={c.copy.deleteTitle}
        description={c.copy.deleteDescription}
        closeLabel={l.close}
        size="sm"
        footer={<>
          <Button variant="secondary" data-autofocus disabled={c.deleting} onClick={c.cancelDelete}>{c.copy.cancel}</Button>
          <Button variant="danger" leadingIcon={<Trash2 />} loading={c.deleting} onClick={c.confirmDelete}>{c.deleting ? c.copy.deleting : c.copy.deleteConfirm}</Button>
        </>}
      >
        {c.pendingDelete && <p className="v12-files__delete-name">{c.pendingDelete.original_filename}</p>}
        {/* The owner keeps the dialog open when deletion fails; its error is shown here, not behind the dialog. */}
        {c.pendingDelete && !c.deleting && c.error === c.copy.deleteError && <Alert tone="danger" live className="v12-files__delete-error">{c.error}</Alert>}
      </Dialog>
    </section>
  );
}

const DOC_TYPE: Record<string, string> = { pdf: 'PDF', docx: 'DOCX', txt: 'TXT', markdown: 'MD' };

function DocumentRow({ c, l, document }: { c: DocumentsController; l: LibraryCopy; document: AiDocument }) {
  const status = documentStatus(document, c.copy);
  const ready = document.status === 'ready';
  const nameId = `v12-doc-${document.id}`;
  const issue = document.status === 'failed' ? (document.issue === 'ocr_required' ? l.issueOcr : c.copy.parseError) : null;
  return (
    <tr className={cx('v12-doc', `v12-doc--${status.kind}`)}>
      <td className="v12-doc__name">
        <span className="v12-doc__icon" aria-hidden="true"><FileText /></span>
        <span className="v12-doc__text">
          <span className="v12-doc__name-text" id={nameId} tabIndex={-1}>{document.original_filename}</span>
          <span className="v12-doc__sub">
            {document.page_count ? `${document.page_count} ${c.copy.pages}` : null}
            {issue && <span className="v12-doc__issue">{issue}</span>}
          </span>
        </span>
      </td>
      <td data-label={c.copy.type} className="v12-doc__type">{DOC_TYPE[document.file_type] ?? document.file_type.toUpperCase()}</td>
      <td data-label={c.copy.size} className="v12-numeric">{formatSize(document.size_bytes, c.lang)}</td>
      <td data-label={c.copy.updated} className="v12-doc__date"><time dateTime={document.created_at}>{formatDay(document.created_at, c.lang)}</time></td>
      <td data-label={c.copy.status}><StatusBadge {...status} /></td>
      <td className="v12-doc__actions">
        <Button size="sm" variant={ready ? 'secondary' : 'ghost'} leadingIcon={<Paperclip />} disabled={!ready} onClick={() => c.useWithTutor(document)} aria-label={l.attachNamed(document.original_filename)} aria-describedby={ready ? undefined : `${nameId}-why`}>
          {c.copy.attach}
        </Button>
        {!ready && <span id={`${nameId}-why`} className="v12-visually-hidden">{l.notReady}</span>}
        <Button size="sm" variant="ghost" className="v12-files__delete" leadingIcon={<Trash2 />} onClick={() => c.requestDelete(document)} aria-label={l.deleteNamed(document.original_filename)}>
          {c.copy.remove}
        </Button>
      </td>
    </tr>
  );
}

/* ============================================================== images */

/** V12 image library: tiles show the real aspect ratio and size (no preview endpoint exists). */
export function ImagesV12({ controller: c }: LibraryImagesChromeProps) {
  const l = LIBRARY_COPY[c.lang];
  const root = useRef<HTMLElement>(null);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [uploadingName, setUploadingName] = useState<string | null>(null);
  useEffect(() => { if (!c.uploading) setUploadingName(null); }, [c.uploading]);
  useFocusAfterDelete(c.images, c.pendingDelete, root, '.v12-image__select');
  const upload = (file: File | undefined) => { if (file) setUploadingName(file.name); c.upload(file); };
  const statuses = c.images.map(image => imageStatus(image, c.copy).kind);
  const count = (kind: StatusKind) => statuses.filter(status => status === kind).length;

  return (
    <section ref={root} className="v12-files__section" aria-labelledby="v12-images-title">
      <header className="v12-files__head">
        <div>
          <h2 className="v12-files__title" id="v12-images-title">{c.copy.title}</h2>
          <p className="v12-files__hint">{c.copy.subtitle}</p>
        </div>
        <div className="v12-files__meter">
          <ProgressBar value={c.images.length} max={MAX_IMAGES} label={l.meterLabel} valueText={l.libraryMeter(c.images.length, MAX_IMAGES)} size="sm" />
        </div>
      </header>

      <UploadZone accept={c.accept} label={c.copy.upload} hint={c.copy.note} uploading={c.uploading} uploadingName={uploadingName} onFile={upload} l={l} />
      <div className="v12-files__notes">
        <p className="v12-files__safety v12-files__safety--private"><LockKeyhole aria-hidden="true" />{c.copy.private}</p>
        <p className="v12-files__safety"><ShieldCheck aria-hidden="true" />{c.copy.safety}</p>
      </div>
      <Notices notice={c.notice} error={c.error} listFailed={c.listFailed} retry={c.reload} retryLabel={c.copy.retry} />

      <div className={cx('v12-select-bar', c.selectedImages.length > 0 && 'v12-select-bar--active')} aria-live="polite">
        <p className="v12-select-bar__text">{c.selectedImages.length > 0 ? l.selectedOf(c.selectedImages.length) : l.selectHint}</p>
        {c.selectedImages.length > 0 && <Button size="sm" variant="primary" leadingIcon={<Bot />} onClick={c.useSelectedWithTutor}>{c.copy.attach}</Button>}
      </div>

      {c.loading
        ? <div className="v12-files__skeleton v12-files__skeleton--grid" role="status" aria-label={c.copy.loading}><i /><i /><i /><i /></div>
        : c.images.length === 0
          ? (!c.listFailed && <div className="v12-files__empty"><EmptyState icon={<ImageIcon />} title={c.copy.emptyTitle} description={c.copy.empty} /></div>)
          : (
            <>
              <div className="v12-files__summary v12-files__summary--row">
                <p className="v12-numeric">{l.summary(count('ready'), count('processing'), count('failed'))}</p>
                <SegmentedControl
                  size="sm"
                  label={l.viewLabel}
                  value={view}
                  onValueChange={value => setView(value as 'grid' | 'list')}
                  options={[{ value: 'grid', label: l.grid, icon: <LayoutGrid /> }, { value: 'list', label: l.list, icon: <ListIcon /> }]}
                />
              </div>
              <p className="v12-files__preview-note">{l.previewNote}</p>
              <ul className={cx('v12-images', view === 'list' && 'v12-images--list')} role="list">
                {c.images.map(image => <li key={image.id}><ImageTile c={c} l={l} image={image} /></li>)}
              </ul>
            </>
          )}

      {c.hasMore && !c.loading && (
        <div className="v12-files__more">
          <Button variant="secondary" loading={c.loadingMore} onClick={c.loadMore}>{c.copy.more}</Button>
        </div>
      )}

      <Dialog
        className="v12-root"
        open={Boolean(c.pendingDelete)}
        onClose={() => { if (!c.deleting) c.cancelDelete(); }}
        title={c.copy.deleteTitle}
        description={c.copy.deleteDescription}
        closeLabel={l.close}
        size="sm"
        footer={<>
          <Button variant="secondary" data-autofocus disabled={c.deleting} onClick={c.cancelDelete}>{c.copy.cancel}</Button>
          <Button variant="danger" leadingIcon={<Trash2 />} loading={c.deleting} onClick={c.confirmDelete}>{c.deleting ? c.copy.deleting : c.copy.deleteConfirm}</Button>
        </>}
      >
        {c.pendingDelete && <p className="v12-files__delete-name">{c.pendingDelete.original_filename}</p>}
        {/* The owner keeps the dialog open when deletion fails; its error is shown here, not behind the dialog. */}
        {c.pendingDelete && !c.deleting && c.error === c.copy.deleteError && <Alert tone="danger" live className="v12-files__delete-error">{c.error}</Alert>}
      </Dialog>
    </section>
  );
}

/**
 * Width/height (as % of a 4:3 frame) of a box with the image's real proportions. This is metadata
 * drawn as a shape, not a preview: the API exposes no image content.
 */
export function shapeBox(width: number, height: number): { width: string; height: string } {
  const frame = 4 / 3;
  const ratio = width > 0 && height > 0 ? width / height : frame;
  return ratio >= frame
    ? { width: '100%', height: `${Math.max(18, (frame / ratio) * 100).toFixed(1)}%` }
    : { width: `${Math.max(18, (ratio / frame) * 100).toFixed(1)}%`, height: '100%' };
}

const IMG_FORMAT: Record<string, string> = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WEBP' };

function ImageTile({ c, l, image }: { c: ImagesController; l: LibraryCopy; image: AiImage }) {
  const status = imageStatus(image, c.copy);
  const selected = c.selected.includes(image.id);
  const ready = image.status === 'ready';
  const shape = shapeBox(image.width, image.height);
  const metaId = `v12-img-${image.id}-meta`;
  const format = IMG_FORMAT[image.mime_type] ?? 'IMG';
  return (
    <article className={cx('v12-image', selected && 'v12-image--selected', !ready && 'v12-image--inactive')} aria-labelledby={`v12-img-${image.id}-name`}>
      <button
        type="button"
        className="v12-image__select"
        aria-pressed={selected}
        aria-label={!ready ? `${image.original_filename}: ${status.label}` : selected ? l.deselect(image.original_filename) : l.select(image.original_filename)}
        aria-describedby={metaId}
        disabled={!ready}
        onClick={() => c.toggle(image)}
      >
        <span className="v12-image__frame" aria-hidden="true">
          <span className="v12-image__shape" style={shape}><ImageIcon /></span>
          <span className="v12-image__dims v12-numeric">{image.width && image.height ? `${image.width}×${image.height}` : format}</span>
        </span>
        <span className="v12-image__check" aria-hidden="true">{selected && <Check />}</span>
      </button>
      <div className="v12-image__body">
        <p className="v12-image__name" id={`v12-img-${image.id}-name`}>{image.original_filename}</p>
        <p className="v12-image__meta v12-numeric" id={metaId}>
          {format} · {formatSize(image.size_bytes, c.lang)} · <time dateTime={image.created_at}>{formatDay(image.created_at, c.lang)}</time>
        </p>
        <div className="v12-image__foot">
          <StatusBadge {...status} />
          <Button size="sm" variant="ghost" className="v12-files__delete" leadingIcon={<Trash2 />} onClick={() => c.requestDelete(image)} aria-label={l.deleteNamed(image.original_filename)}>
            <span className="v12-image__delete-label">{c.copy.remove}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}
