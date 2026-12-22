# Engineerus Quest V12 — Phase 9: Authentication, Onboarding, Feedback, Dialogs and Errors

The feature inventory, written before implementation, is in `v12-auth-inventory.md`.

## Implementation

- **`AuthModal`:**
  - gets an optional `renderV12(controller)`;
  - `handleSubmit`, `handleGoogleSignIn` and `handleLogout` were moved **unchanged** above the `if (!isOpen)` return;
  - both legacy views and the close labels are byte-identical (`1e93639a…`, `3a621a41…`).
- **`BetaFeedbackModal`:**
  - gets `renderV12`;
  - its copy, `close` and `submit` were moved unchanged above the `if (!open)` return;
  - the legacy view is byte-identical (`78c4d09c…`).
- **`RootErrorBoundary`:**
  - gets an optional `renderFallback` (the same localized copy, never the error);
  - the legacy fallback markup is byte-identical (`9707693e…`);
  - **`main.tsx` is unchanged**: production keeps the legacy fallback; only the V12 preview passes `renderFallback`.
- **Tutor "Очистить всё":**
  - the legacy handler still asks `window.confirm(clearSavedNotesPrompt)` (same RU/KK/EN question) before clearing;
  - the post-confirmation clear is exposed as `clearSavedNotesConfirmed`;
  - the V12 Tutor now asks with a V12 destructive dialog (Cancel focused by default, then "Очистить всё") instead of the native confirm.
- **`src/components/authController.ts`:** `AuthController`, `FeedbackController` and `ErrorFallbackProps`.
- **`src/design/v12/auth/`:** `AuthDialogsV12.tsx`, `authCopy.ts` and `auth.css`.
  - **`AuthDialogV12`:**
    - V12 `Dialog` (native modal, focus on Email, Escape, focus return; the backdrop does not dismiss the form);
    - sign-in and registration segmented control;
    - the legacy fields, `required`, autocomplete hints, placeholders and button labels;
    - error (`alert`), e-mail confirmation (`status`) and not-configured warning;
    - submit and Google disabled while busy or when not configured;
    - a signed-in account view with sign-out.
    
    **Only email/password and Google; no password recovery** (none exists).
  - **`FeedbackDialogV12`:**
    - the same categories, default rating 4, fixed product area, 3–2000 character message with counter, and privacy and escalation notes;
    - sending, error (message kept) and success (thank-you plus Close) states;
    - initial focus on Category.
  - **`ErrorFallbackV12`:** a themed card (stored theme, document language) with logo, title, help and Reload. No error details, no context or hooks.
- **Integration:**
  - chrome slots `AuthDialog` and `FeedbackDialog`; App passes `renderV12` only when the DEV slot exists;
  - the V12 preview wraps the app in `RootErrorBoundary renderFallback`;
  - CSS is imported only by the preview.
- **Onboarding:** beta onboarding is already the V12 Dashboard panel (Phase 2), unchanged. `OnboardingModal` is unused dead code and is not wired.
- **Fixtures (localhost DEV only):**
  - `?auth=demo` replaces the Supabase client's sign-in, sign-up and OAuth methods in memory with synthetic outcomes (`wrong` password, `unconfirmed`, `taken`, `closed` → `signup_disabled`, short password → `weak_password`, success → `SIGNED_IN`);
  - `?feedback=fail` (500 on feedback);
  - `?crash=1` (a throwing component to show the fallback).

## Verification

- **Typecheck:** PASS.
- **Production build:** PASS.
  - CSS `index-*.css` hash `c7aac038719a4918` is **unchanged**.
  - No V12 identifiers in `dist`.
  - Main chunk 518.52 kB (+0.81 kB: the render-prop branches in AuthModal, BetaFeedbackModal and RootErrorBoundary, which live in the main chunk).
- **Tests:**
  - new `tests/v12-auth.test.ts`: 13/13;
  - existing auth-session, auth-diagnostics, beta-ui, root-error-boundary, chat, tutor and UI suites: 152/153 (the one failure is pre-existing);
  - full safe suite: **655 tests, 654 pass, 1 pre-existing failure** ("browser title uses the Engineerus Quest product name").
- **Legacy unchanged:**
  - hash tests on every legacy view;
  - `p1-preview` (no V12 slots) still opens the legacy `.eq-auth-dialog`;
  - production entry `main.tsx` untouched; production CSS hash unchanged.
- **Browser flows (synthetic):**
  - **Sign-in:** invalid credentials, unconfirmed e-mail, then a successful sign-in that closes the dialog and signs in.
  - **Registration:** duplicate, closed registration (generic message), weak password, and e-mail confirmation.
  - **Feedback:** required message, counter, success, error (message kept), Escape and focus return.
  - **Tutor clear-all:** no native confirm; Cancel keeps the solutions and returns focus; Confirm clears them.
  - **Crash fallback:** in the stored theme, with no error details.
- **Screenshots:** `build/v12-validation/auth9/` (45).
  - 1440, 768, 375 and 320 px × light/dark: sign-in, registration error, feedback, error fallback.
  - Additional states: sign-in error, confirmation notice, submitting, feedback success, feedback error, Tutor clear confirmation (1440 light/dark, 375, 320), KK sign-in, EN registration, EN feedback (375), KK fallback (375).
- **Touch / text / overflow:** 20 views (sign-in, registration error, feedback, feedback done, fallback × 320/375/768/1440).
  - 0 targets under 44 px;
  - minimum text 12 px;
  - no overflow.
- **Contrast:** light ≥ 5.25, dark ≥ 4.97 (the shared primary button).
- **Keyboard:**
  - Enter on "Войти" opens the dialog with focus on Email; Tab moves to Password; Enter submits;
  - the error is announced; Tab stays inside the dialog with a visible ring;
  - Escape closes and returns focus to "Войти".
- **Found and fixed during review:** the new `.v12-feedback` class collided with the learning kit's answer-feedback class, making the closed feedback dialog visible. It was renamed to `.v12-beta-feedback`.

## Known limitations (existing behaviour, not changed)

- **No password recovery**, magic link, phone sign-in or additional providers: none exist in the app.
- **Registration restrictions** live in the hosted Supabase project. A closed-registration error (for example `signup_disabled`) shows the generic authentication message, as in legacy.
- **No client-side password rules or confirm-password field.** Supabase decides (`weak_password` is mapped).
- **Auth errors persist when switching between sign-in and registration**, as in legacy.
- **Google sign-in leaves the page;** until then the buttons stay busy.
- **Admin "revoke admin" still uses `window.confirm`.** The Admin page is not redesigned yet.
- **`OnboardingModal` is dead code;** left untouched.
- **The V12 error fallback is preview-only.** Production keeps the legacy unstyled fallback until V12 is adopted for production.
