# Engineerus Quest V12 — Phase 9 inventory: Authentication, Onboarding, Feedback, Dialogs, Errors (before redesign)

This was a read-only audit, written before any Phase 9 UI work. It records only what exists.

## Authentication: `AuthModal` (`src/components/AuthModal.tsx`) and `AuthContext`

- **Opened by:**
  - App `isAuthOpen`, through `onRequireAuth` from every guest state;
  - the header account button when signed out;
  - the More sheet and the Dashboard guest CTA.
- **Focus:** `useDialogFocus` (initial focus on the email field, Tab trap, Escape closes, focus returns to the opener). A custom `div role="dialog"`.
- **Signed-out view:**
  - tabs "Войти" / "Регистрация" (`aria-pressed` buttons);
  - **sign-in:** email (`type=email`, required), password (required);
  - **sign-up:** adds "Имя / Никнейм" (required).
  
  These are browser-required validation only: no client password rules, no length checks, no confirm-password field.
  - **Submit (sign-in):** `auth.signInWithPassword(email.trim(), password)`.
  - **Submit (sign-up):** `auth.signUp(email.trim(), password, username)`, which sends `username` and `display_name` as user metadata. If Supabase returns no session, the info message is "Проверьте почту и подтвердите аккаунт перед входом." and the modal stays open; otherwise it closes.
  - **"Продолжить с Google":** `signInWithOAuth({ provider: 'google', redirectTo: origin })`, which navigates away. Only an error is shown, and the button stays busy until the redirect.
  - **Errors:** `authErrorMessage` maps the Supabase error code: `invalid_credentials`, `email_not_confirmed`, `weak_password`, `email_address_invalid`, `over_email_send_rate_limit`, and `email_exists` / `user_already_exists` (sign-up only, without revealing whether the account exists). Everything else gets the generic message.
  - **Not configured:** a warning ("Supabase Auth не настроен…"), with Submit and Google disabled.
  - **Busy state:** Submit and Google are disabled while submitting.
- **Signed-in view** (shown if the modal is open while a session exists): logo, the user's email, and "Выйти" (`signOut`), with any error shown.
- **Registration restrictions:** there are **none in the client** and none in the local Supabase config (`enable_signup = true`, `enable_confirmations = false`). A closed-registration setting on the hosted Supabase project surfaces only as a Supabase error (for example `signup_disabled`), which the UI shows as the generic message. The UI must not bypass or pre-empt that.
- **Password recovery:** **not supported.** There is no reset UI and no `resetPasswordForEmail` call. Only the duplicate-sign-up message suggests "восстановить пароль".
- **Not present:** magic link, phone/OTP, any providers other than email/password and Google, "remember me", and show-password.

## Onboarding

- **Beta onboarding:**
  - App loads `GET /api/beta/state`, auto-starts with `POST /api/beta/onboarding/start`, and completes with `POST /api/beta/onboarding/complete`;
  - legacy shows `BetaOnboardingCard` (four navigation actions: profile, AI Tutor, quests, projects; plus "Завершить знакомство");
  - **the V12 Dashboard already presents this** (`OnboardingPanel`, Phase 2): the same four destinations, completion, loading, and error with retry.
- **`OnboardingModal.tsx`:** **not imported anywhere** (dead code). Not redesigned and not wired.

## Beta feedback: `BetaFeedbackModal`

- **Opened by:** the footer "Сообщить о проблеме или отправить бета-отзыв" (signed-in only) and the V12 header feedback button.
- **Fields:**
  - category (bug, confusing_ux, feature_request, ai_answer_quality, project_engimatch, other; default "bug");
  - rating 1–5 (default 4);
  - the product area (fixed, from the current tab; read-only);
  - message (required, 3–2000 characters, with a counter).
- **Copy and notes:** a privacy warning (no passwords, tokens or private messages) and an abuse/access escalation note.
- **Submit:** `POST /api/beta/feedback`. On success the form is replaced by a thank-you status; on error an alert is shown and the form stays. Close resets the message and state.
- **Focus:** `useDialogFocus` (initial focus on Category).

## Confirmation and deletion dialogs

| Dialog | Status |
|---|---|
| Tutor: delete chat, rename chat | V12 dialogs (Phase 4) |
| Documents / Images: delete | V12 dialog (Phase 5) |
| Projects / Recruitment confirmations | V12 (Phase 6) |
| Messages: start conversation | V12 dialog (Phase 7) |
| **Tutor: "Очистить всё" saved solutions** | **native `window.confirm`, also reached from the V12 Tutor.** Phase 9 replaces it in V12 with a V12 confirm dialog; the legacy handler is unchanged. |
| Admin: revoke admin (`window.confirm`) | Admin page not yet redesigned (out of scope) |
| `LibraryDeleteDialog` (legacy) | used by legacy Documents/Images only |

## Error boundary: `RootErrorBoundary`

- Catches render errors and does not keep or show error details.
- The language comes from localStorage or `<html lang>`; no hooks or context are used.
- The fallback is unstyled: title, help text and a "Обновить страницу" button (`location.reload()`).
- It wraps the app in `main.tsx` (production) and in the V12 preview.

## Shared modal interfaces

The V12 More sheet, command palette and theme/language controls were already redesigned in Phase 2. The legacy `BottomNav` menu and `AiAttachmentPicker` are legacy-only.

## Phase 9 plan

- **`AuthModal`:** `renderV12` after all hooks; the handlers move unchanged above the `if (!isOpen)` return; both legacy views are hash-tested.
- **`BetaFeedbackModal`:** the same approach.
- **V12 Auth and V12 Feedback dialogs:**
  - use the V12 `Dialog` (native `<dialog>`, focus, Escape);
  - keep identical texts, validation attributes, error and info messages, and disabled rules;
  - add no new providers, no recovery and no password rules.
- **`RootErrorBoundary`:** an optional `renderFallback` used only by the V12 preview; production `main.tsx` stays unchanged.
- **Tutor "clear all":** expose the existing post-confirmation clear as a controller action; V12 asks with a V12 confirm dialog using the same message.
- **Fixture:** a localhost-only `?auth=demo` overlay replacing the Supabase client's sign-in, sign-up and OAuth methods in memory (synthetic outcomes; nothing sent anywhere), plus `?crash=1` to show the error fallback.
