# Attribution review — "@Rixxman" credit and runtime guard (R1, documentation only)

- **Date:** 2026-12-19
- **Branch:** `hotfix/r1-trust-access` (from production `e08d827`)
- **No change** was made to the credit, the translations or the guard. A decision requires the owner's verified approval.

## What production ships (verified, `e08d827`)

| Element | Location | Behaviour |
|---|---|---|
| Guard | `src/utils/integrity.ts`, `verifySystemIntegrity(attributionText)` | **Throws** `Error('System halted: Missing mandatory attribution token for tg: @Rixxman')` if the text does not contain `@Rixxman` |
| Guard call sites | `src/App.tsx:155`, `src/components/Header.tsx:27`, `src/components/AIAssistantTab.tsx:235` (all `useEffect`s on `t.attributionCaption`) | A missing or edited caption in any language crashes the app at runtime. There is no error boundary on `main`, so the result is a blank page. |
| Captions | `src/data.ts` keys `attributionCaption` (RU "Создано при поддержке tg: @Rixxman", KK "tg: @Rixxman қн", EN "Created with support from tg: @Rixxman") | Rendered in the footer at `src/App.tsx:584` |
| Live site | https://equest.kz footer: "Создано при поддержке tg: @Rixxman" | Observed 2026-12-19 |

**Dependency:** the guard, the three call sites and the three captions must stay consistent. Removing or translating the caption without removing the guard breaks the whole app. Removing the guard without an approved decision may breach an attribution expectation.

## Available evidence about the requirement

- The credit and the guard were introduced in commit `54f081e` (2026-07-22, message "-") together with the initial frontend. The code comment calls the attribution "mandatory", but **no LICENSE, NOTICE, agreement or contract** in the repository states such a requirement. The repository has no LICENSE file, and the README and `metadata.json` contain no attribution terms.
- Commit `ecc5666` (2026-10-17, branch `fix/signup-rate-ai-ui-stabilization`) removed the footer credit while leaving the guard. **It is not part of production** (`main` still renders the credit).
- Staging commit `dfb9d04` (2026-12-02, not in production) removes the guard and the captions, and adds `docs/attribution-removal-permission.md`. That record explicitly says the permission is **founder-reported**, that the developer's original message was not supplied, and that it is **not independently verified legal evidence**.

## Status and owner decision required

- **Unresolved.** No verified licence or contract establishes the requirement, and no verified permission removes it.
- **Options for the owner:**
  1. Keep the credit and guard (current production).
  2. Obtain written confirmation from the developer, store it securely (not in the public repository), and then remove the guard and captions **together** in one reviewed change. Keep the root error boundary.
  3. Keep the credit, and replace the crashing guard with a non-crashing build-time check. This also needs approval, because it changes an "integrity" mechanism.
- **R1 constraint respected:** the R1 changes (leaderboard, registration) do not touch `attributionCaption`, `integrity.ts`, the footer or the guard call sites. The full test suite (including the existing translation tests) passes.
