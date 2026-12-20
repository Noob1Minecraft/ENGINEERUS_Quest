import React, { useRef, useState } from 'react';
import { LockKeyhole, MessageSquareText, Search, ShieldCheck, ShieldX, Star, UserCog, UserMinus, UserPlus } from 'lucide-react';
import type { AdminController, AdminGateState } from '../../../components/adminController';
import type { AdminFeedback, AdminFeedbackStatus } from '../../../admin/adminApi';
import type { Language } from '../../../types';
import { Alert, Badge, Button, Card, Dialog, EmptyState, ErrorState, Input, PageHeader, Select, SkeletonList, TabPanel, Tabs } from '../ui';
import { cx } from '../ui/utils';
import { ADMIN_COPY, type AdminV12Copy } from './adminCopy';

const LOCALE: Record<Language, string> = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' };
const KK_MONTHS = ['қаң.', 'ақп.', 'нау.', 'сәу.', 'мам.', 'мау.', 'шіл.', 'там.', 'қыр.', 'қаз.', 'қар.', 'жел.'];
const STATUS_TONE: Record<AdminFeedbackStatus, 'accent' | 'warning' | 'success'> = { new: 'accent', reviewed: 'warning', resolved: 'success' };

export function formatDate(value: string, lang: Language, withTime = false): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const time = withTime ? `, ${date.toLocaleTimeString(LOCALE[lang], { hour: '2-digit', minute: '2-digit' })}` : '';
  if (lang === 'kk') return `${date.getDate()} ${KK_MONTHS[date.getMonth()]} ${date.getFullYear()}${time}`;
  return `${date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' })}${time}`;
}

/** Same fallback as the legacy displayName(): display name, username, or "Engineer" + id prefix. */
export function personName(value: { display_name: string | null; username: string | null; user_id?: string; submitter_id?: string }): string {
  return value.display_name || value.username || `Engineer ${(value.user_id || value.submitter_id || '').slice(0, 8)}`;
}
const initial = (name: string, lang: Language) => name.slice(0, 1).toLocaleUpperCase(LOCALE[lang]);

/**
 * Presents App's existing admin access states. It never decides access: App mounts AdminTab only when
 * the signed-in user's server check (GET /api/admin/access) returned is_admin.
 */
export function AdminGateV12({ state, lang, onSignIn, onRetry }: { state: AdminGateState; lang: Language; onSignIn: () => void; onRetry: () => void }) {
  const t = ADMIN_COPY[lang];
  const title = lang === 'ru' ? 'Администрирование' : lang === 'kk' ? 'Әкімшілендіру' : 'Administration';
  return (
    <div className="v12-root v12-page v12-admin" data-admin-state={state}>
      <PageHeader title={title} headingId="v12-admin-title" />
      {state === 'loading' && <SkeletonList rows={3} label={t.gateLoading} />}
      {state === 'error' && <ErrorState title={t.gateErrorTitle} action={<Button variant="secondary" onClick={onRetry}>{t.retry}</Button>} />}
      {state === 'guest' && (
        <div className="v12-admin__gate">
          <EmptyState icon={<LockKeyhole />} title={t.gateGuestTitle} description={t.gateGuestBody} actions={<Button variant="primary" onClick={onSignIn}>{t.signIn}</Button>} headingLevel={2} />
        </div>
      )}
      {state === 'denied' && (
        <div className="v12-admin__gate">
          <EmptyState icon={<ShieldX />} title={t.gateDeniedTitle} description={t.gateDeniedBody} headingLevel={2} />
        </div>
      )}
      <p className="v12-admin__server-note"><ShieldCheck aria-hidden="true" />{t.serverNote}</p>
    </div>
  );
}

/** V12 Admin panel. Data, requests and permission-sensitive actions are AdminTab's own (controller). */
export function AdminV12({ controller: c }: { controller: AdminController }) {
  const t = ADMIN_COPY[c.lang];
  const l = c.copy;
  if (c.status === 'loading') {
    return <div className="v12-root v12-page v12-admin"><PageHeader eyebrow={l.eyebrow} title={l.title} headingId="v12-admin-title" /><SkeletonList rows={4} label={l.loading} /></div>;
  }
  if (c.status === 'error') {
    return <div className="v12-root v12-page v12-admin"><PageHeader eyebrow={l.eyebrow} title={l.title} headingId="v12-admin-title" /><ErrorState title={l.error} action={<Button variant="secondary" onClick={c.reload}>{l.retry}</Button>} /></div>;
  }
  return (
    <div className="v12-root v12-page v12-admin">
      <PageHeader eyebrow={<span className="v12-admin__eyebrow"><ShieldCheck aria-hidden="true" />{l.eyebrow}</span>} title={l.title} description={l.description} headingId="v12-admin-title">
        <Tabs
          id="v12-admin"
          label={t.tabsLabel}
          value={c.section}
          onValueChange={value => c.setSection(value as 'feedback' | 'admins')}
          items={[
            { id: 'feedback', label: l.feedback, icon: <MessageSquareText />, count: c.feedback.length },
            { id: 'admins', label: l.admins, icon: <UserCog />, count: c.admins.length },
          ]}
        />
      </PageHeader>
      {c.actionError && <Alert tone="danger" live>{c.actionError}</Alert>}
      {c.notice && <Alert tone="success" live>{c.notice}</Alert>}
      <TabPanel tabsId="v12-admin" item="feedback" value={c.section}><FeedbackPanel c={c} t={t} /></TabPanel>
      <TabPanel tabsId="v12-admin" item="admins" value={c.section}><AdminsPanel c={c} t={t} /></TabPanel>
    </div>
  );
}

function FeedbackPanel({ c, t }: { c: AdminController; t: AdminV12Copy }) {
  const l = c.copy;
  const detailHeading = useRef<HTMLHeadingElement>(null);
  if (c.feedback.length === 0) {
    return <div className="v12-admin__gate"><EmptyState icon={<MessageSquareText />} title={l.emptyFeedback} description={l.emptyFeedbackHint} /></div>;
  }
  const select = (id: string) => {
    c.selectFeedback(id);
    // On one-column layouts the detail is below the list: move focus there so it is not missed.
    if (window.matchMedia?.('(max-width: 1023px)').matches) window.setTimeout(() => { detailHeading.current?.focus(); detailHeading.current?.scrollIntoView({ block: 'start' }); }, 0);
  };
  const item = c.selectedFeedback;
  return (
    <div className="v12-admin__feedback">
      <section className="v12-admin__inbox" aria-labelledby="v12-admin-inbox">
        <header className="v12-admin__inbox-head">
          <h2 id="v12-admin-inbox">{t.inbox}</h2>
          <p className="v12-admin__muted">{t.latest(c.feedback.length)}</p>
        </header>
        <ul className="v12-admin__rows" role="list">
          {c.feedback.map(row => {
            const name = personName({ display_name: row.submitter_display_name, username: row.submitter_username, submitter_id: row.submitter_id });
            const selected = row.id === c.selectedFeedbackId;
            return (
              <li key={row.id}>
                <button type="button" className={cx('v12-admin__row', selected && 'is-selected')} aria-current={selected ? 'true' : undefined} onClick={() => select(row.id)}>
                  <span className="v12-admin__row-top">
                    <Badge tone={STATUS_TONE[row.status]} size="sm">{l[row.status]}</Badge>
                    <time dateTime={row.created_at}>{formatDate(row.created_at, c.lang)}</time>
                  </span>
                  <strong className="v12-admin__row-name">{name}</strong>
                  <span className="v12-admin__row-preview">{row.message}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <Card padding="lg" className="v12-admin__detail" aria-live="polite">
        {!item ? <p className="v12-admin__muted">{l.selectFeedback}</p> : <FeedbackDetail c={c} t={t} item={item} headingRef={detailHeading} />}
      </Card>
    </div>
  );
}

function FeedbackDetail({ c, t, item, headingRef }: { c: AdminController; t: AdminV12Copy; item: AdminFeedback; headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const l = c.copy;
  const name = personName({ display_name: item.submitter_display_name, username: item.submitter_username, submitter_id: item.submitter_id });
  const busy = c.busyId === item.id;
  return (
    <div className="v12-admin__detail-body">
      <div className="v12-admin__detail-head">
        <div>
          <p className="v12-admin__eyebrow-text">{t.detail}</p>
          <h3 id="v12-admin-detail" ref={headingRef} tabIndex={-1}>{name}</h3>
          {item.submitter_username && <p className="v12-admin__muted">@{item.submitter_username}</p>}
        </div>
        <Badge tone={STATUS_TONE[item.status]}>{l[item.status]}</Badge>
      </div>
      <dl className="v12-admin__meta">
        <div><dt>{l.rating}</dt><dd><Star aria-hidden="true" /><span className="v12-numeric">{t.ratingValue(item.rating)}</span></dd></div>
        <div><dt>{l.area}</dt><dd>{t.areas[item.product_area] ?? item.product_area}</dd></div>
        <div><dt>{l.category}</dt><dd>{t.categories[item.category] ?? item.category}</dd></div>
        <div><dt>{l.submitted}</dt><dd><time dateTime={item.created_at}>{formatDate(item.created_at, c.lang, true)}</time></dd></div>
      </dl>
      <p className="v12-admin__message">{item.message}</p>
      <div className="v12-admin__status">
        <Select
          label={l.statusLabel}
          value={item.status}
          disabled={busy}
          onChange={event => c.changeFeedbackStatus(item, event.target.value as AdminFeedbackStatus)}
          options={[{ value: 'new', label: l.new }, { value: 'reviewed', label: l.reviewed }, { value: 'resolved', label: l.resolved }]}
        />
        {busy && <p className="v12-admin__muted" role="status">{l.saving}</p>}
      </div>
    </div>
  );
}

function AdminsPanel({ c, t }: { c: AdminController; t: AdminV12Copy }) {
  const l = c.copy;
  const [pendingRevoke, setPendingRevoke] = useState<{ id: string; name: string } | null>(null);
  // Granting administrator rights is a privileged change: it asks first, like revoking.
  const [pendingGrant, setPendingGrant] = useState<{ id: string; name: string } | null>(null);
  // One request per confirmation: a fast double click lands before the dialog state re-renders.
  const confirmHandled = useRef(false);
  const tooShort = c.query.trim().length < 2;
  return (
    <div className="v12-admin__roles">
      <Card padding="lg" aria-labelledby="v12-admin-current">
        <h2 id="v12-admin-current" className="v12-admin__h2">{t.adminsCount(c.admins.length)}</h2>
        <ul className="v12-admin__people" role="list">
          {c.admins.map(admin => {
            const name = personName(admin);
            const self = admin.user_id === c.currentUserId;
            return (
              <li key={admin.user_id} className="v12-admin__person">
                <span className="v12-admin__avatar" aria-hidden="true">{initial(name, c.lang)}</span>
                <span className="v12-admin__who">
                  <strong>{name}</strong>
                  <span>{admin.username ? `@${admin.username}` : admin.user_id.slice(0, 8)} · {t.grantedOn(formatDate(admin.granted_at, c.lang))}</span>
                </span>
                {self
                  ? <Badge tone="accent">{l.current}</Badge>
                  : (
                    <Button variant="danger" size="sm" leadingIcon={<UserMinus />} disabled={c.busyId === admin.user_id} loading={c.busyId === admin.user_id} aria-haspopup="dialog" onClick={() => { confirmHandled.current = false; setPendingRevoke({ id: admin.user_id, name }); }}>
                      {l.removeAdmin}
                    </Button>
                  )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card padding="lg" aria-labelledby="v12-admin-search">
        <h2 id="v12-admin-search" className="v12-admin__h2">{l.searchLabel}</h2>
        <form className="v12-admin__search" role="search" onSubmit={c.search}>
          <Input label={l.searchLabel} hideLabel value={c.query} minLength={2} maxLength={80} placeholder={l.searchPlaceholder} leadingIcon={<Search />} hint={t.searchHint} onChange={event => c.setQuery(event.target.value)} />
          <Button type="submit" variant="primary" loading={c.searching} disabled={c.searching || tooShort}>{c.searching ? l.saving : l.searchAction}</Button>
        </form>
        {c.results.length > 0 && (
          <ul className="v12-admin__people" role="list">
            {c.results.map(user => {
              const name = personName(user);
              return (
                <li key={user.user_id} className="v12-admin__person">
                  <span className="v12-admin__avatar" aria-hidden="true">{initial(name, c.lang)}</span>
                  <span className="v12-admin__who"><strong>{name}</strong><span>{user.username ? `@${user.username}` : user.user_id.slice(0, 8)}</span></span>
                  {user.is_admin
                    ? <Badge tone="success">{t.isAdmin}</Badge>
                    : <Button variant="secondary" size="sm" leadingIcon={<UserPlus />} disabled={c.busyId === user.user_id} loading={c.busyId === user.user_id} onClick={() => { confirmHandled.current = false; setPendingGrant({ id: user.user_id, name }); }}>{l.makeAdmin}</Button>}
                </li>
              );
            })}
          </ul>
        )}
        {!c.searching && !tooShort && c.results.length === 0 && <p className="v12-admin__muted v12-admin__none">{l.noUsers}</p>}
      </Card>

      <Dialog
        className="v12-root v12-admin-confirm"
        open={Boolean(pendingRevoke)}
        onClose={() => setPendingRevoke(null)}
        title={l.confirmRevoke}
        description={pendingRevoke ? `${t.revokeBody(pendingRevoke.name)} ${t.revokeServer}` : undefined}
        closeLabel={t.close}
        size="sm"
        footer={(
          <>
            <Button variant="secondary" data-autofocus onClick={() => setPendingRevoke(null)}>{t.cancel}</Button>
            <Button variant="danger" leadingIcon={<UserMinus />} onClick={() => { if (confirmHandled.current) return; confirmHandled.current = true; const target = pendingRevoke; setPendingRevoke(null); if (target) c.revokeConfirmed(target.id); }}>{l.removeAdmin}</Button>
          </>
        )}
      />

      <Dialog
        className="v12-root v12-admin-confirm"
        open={Boolean(pendingGrant)}
        onClose={() => setPendingGrant(null)}
        title={t.grantTitle}
        description={pendingGrant ? t.grantBody(pendingGrant.name) : undefined}
        closeLabel={t.close}
        size="sm"
        footer={(
          <>
            <Button variant="secondary" data-autofocus onClick={() => setPendingGrant(null)}>{t.cancel}</Button>
            <Button variant="primary" leadingIcon={<UserPlus />} onClick={() => { if (confirmHandled.current) return; confirmHandled.current = true; const target = pendingGrant; setPendingGrant(null); if (target) c.promote(target.id); }}>{l.makeAdmin}</Button>
          </>
        )}
      />
    </div>
  );
}
