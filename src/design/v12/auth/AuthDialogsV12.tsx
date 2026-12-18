import React from 'react';
import { ArrowRight, Lock, LogOut, Mail, MessageSquareText, RotateCw, ShieldAlert, User } from 'lucide-react';
import type { AuthController, ErrorFallbackProps, FeedbackCategory, FeedbackController } from '../../../components/authController';
import { Alert, BrandLogo, Button, Dialog, Input, SegmentedControl, Select, Textarea, ThemeRoot, type V12Theme } from '../ui';
import { AUTH_COPY } from './authCopy';

/**
 * V12 sign-in / registration dialog. Supabase calls, error mapping, the e-mail confirmation notice and
 * the closing rules are AuthModal's own (controller). Only the providers AuthModal supports are shown
 * (email + password, Google); there is no password recovery because the application has none.
 */
export function AuthDialogV12({ controller: c }: { controller: AuthController }) {
  const t = AUTH_COPY[c.lang];
  if (c.user) {
    return (
      <Dialog className="v12-root v12-auth" open={c.open} onClose={c.close} title={t.accountTitle} closeLabel={t.closeAccount} size="sm">
        <div className="v12-auth__account">
          <BrandLogo size={56} className="v12-auth__logo" />
          <p className="v12-auth__muted">{t.accountIntro}</p>
          <p className="v12-auth__email">{c.user.email}</p>
          {c.errorMsg && <Alert tone="danger" live>{c.errorMsg}</Alert>}
          <Button variant="secondary" leadingIcon={<LogOut />} loading={c.submitting} disabled={c.submitting} onClick={c.signOut} className="v12-auth__wide" data-autofocus>
            {t.signOut}
          </Button>
        </div>
      </Dialog>
    );
  }
  const register = c.isRegister;
  const blocked = c.submitting || !c.configured;
  return (
    <Dialog
      className="v12-root v12-auth"
      open={c.open}
      onClose={c.close}
      title={register ? t.signUpTitle : t.signInTitle}
      description={register ? t.signUpIntro : t.signInIntro}
      closeLabel={t.closeAuth}
      size="sm"
      dismissOnBackdrop={false}
    >
      <div className="v12-auth__body">
        <BrandLogo size={48} className="v12-auth__logo" />
        <SegmentedControl
          label={t.modeLabel}
          value={register ? 'sign-up' : 'sign-in'}
          onValueChange={value => c.setIsRegister(value === 'sign-up')}
          options={[{ value: 'sign-in', label: c.loginLabel }, { value: 'sign-up', label: c.registerLabel }]}
        />
        {c.errorMsg && <Alert tone="danger" live>{c.errorMsg}</Alert>}
        {c.infoMsg && <Alert tone="success" live>{c.infoMsg}</Alert>}
        {!c.configured && <Alert tone="warning">{t.notConfigured}</Alert>}
        <form className="v12-auth__form" onSubmit={c.submit} aria-label={register ? t.signUpTitle : t.signInTitle}>
          {register && (
            <Input label={t.nameLabel} required value={c.username} onChange={event => c.setUsername(event.target.value)} placeholder={t.namePlaceholder} leadingIcon={<User />} autoComplete="nickname" />
          )}
          <Input label={t.email} type="email" required value={c.email} onChange={event => c.setEmail(event.target.value)} placeholder={t.emailPlaceholder} leadingIcon={<Mail />} autoComplete="email" inputMode="email" data-autofocus />
          <Input label={t.password} type="password" required value={c.password} onChange={event => c.setPassword(event.target.value)} placeholder="••••••••" leadingIcon={<Lock />} autoComplete={register ? 'new-password' : 'current-password'} />
          <Button type="submit" variant="primary" size="lg" className="v12-auth__wide" loading={c.submitting} disabled={blocked} trailingIcon={<ArrowRight />}>
            {register ? c.registerLabel : c.loginLabel}
          </Button>
        </form>
        <p className="v12-auth__or" aria-hidden="true"><span>{t.or}</span></p>
        <Button variant="secondary" size="lg" className="v12-auth__wide" disabled={blocked} onClick={c.signInWithGoogle} leadingIcon={<GoogleMark />}>
          {t.google}
        </Button>
      </div>
    </Dialog>
  );
}

/** Monochrome "G" mark (decorative; the button text names the provider). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.7 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.84 0 3.07.78 3.77 1.46l2.57-2.48C16.7 3.7 14.56 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.06-1.06-.14-1.51Z" />
    </svg>
  );
}

/**
 * V12 beta feedback dialog. Categories, rating, the fixed product area, the 3–2000 character message,
 * submission (POST /api/beta/feedback) and the reset-on-close rule are BetaFeedbackModal's own.
 */
export function FeedbackDialogV12({ controller: c }: { controller: FeedbackController }) {
  const t = AUTH_COPY[c.lang];
  const saving = c.state === 'saving';
  return (
    <Dialog className="v12-root v12-beta-feedback" open={c.open} onClose={c.close} title={c.title} description={c.warning} closeLabel={c.closeLabel} size="md" dismissOnBackdrop={false}>
      {c.state === 'success' ? (
        <div className="v12-beta-feedback__done">
          <Alert tone="success" live>{t.fbSuccess}</Alert>
          <Button variant="secondary" onClick={c.close} data-autofocus>{t.fbClose}</Button>
        </div>
      ) : (
        <form className="v12-beta-feedback__form" onSubmit={c.submit}>
          <div className="v12-beta-feedback__row">
            <Select
              label={t.fbCategory}
              value={c.category}
              onChange={event => c.setCategory(event.target.value as FeedbackCategory)}
              options={(Object.keys(c.categoryLabels) as FeedbackCategory[]).map(value => ({ value, label: c.categoryLabels[value] }))}
              data-autofocus
            />
            <Select
              label={t.fbRating}
              value={String(c.rating)}
              onChange={event => c.setRating(Number(event.target.value))}
              options={[1, 2, 3, 4, 5].map(value => ({ value: String(value), label: t.fbRatingValue(value) }))}
            />
          </div>
          <dl className="v12-beta-feedback__area"><dt>{t.fbArea}</dt><dd>{c.productAreaLabel}</dd></dl>
          <Textarea
            label={t.fbMessage}
            required
            minLength={3}
            maxLength={2000}
            rows={5}
            value={c.message}
            onChange={event => c.setMessage(event.target.value)}
            hint={<span className="v12-numeric">{t.fbCounter(c.message.length)}</span>}
          />
          {c.state === 'error' && <Alert tone="danger" live>{t.fbError}</Alert>}
          <Button type="submit" variant="primary" leadingIcon={<MessageSquareText />} loading={saving} disabled={saving} className="v12-auth__wide">
            {saving ? t.fbSending : c.title}
          </Button>
        </form>
      )}
      <p className="v12-beta-feedback__note"><ShieldAlert aria-hidden="true" />{t.fbNote}</p>
    </Dialog>
  );
}

/**
 * V12 root error fallback. It renders outside the failed tree: no context, no hooks and no error details;
 * only RootErrorBoundary's localized copy, the stored theme and a reload button.
 */
export function ErrorFallbackV12({ language, title, help, reload, onReload, theme }: ErrorFallbackProps & { theme: V12Theme }) {
  const t = AUTH_COPY[language];
  return (
    <ThemeRoot theme={theme} lang={language} className="v12-error-page">
      <main className="v12-error-page__card" role="alert">
        <BrandLogo size={56} className="v12-error-page__logo" />
        <p className="v12-error-page__eyebrow">{t.errEyebrow}</p>
        <h1 className="v12-error-page__title">{title}</h1>
        <p className="v12-error-page__help">{help}</p>
        <Button variant="primary" size="lg" leadingIcon={<RotateCw />} onClick={onReload}>{reload}</Button>
      </main>
    </ThemeRoot>
  );
}
