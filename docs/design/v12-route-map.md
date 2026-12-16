# V12 route map

Every destination the current application can show, and where it lives in the V12 shell. The shell only presents navigation: destination IDs, labels, icons, permissions and handlers come from the existing registry (`src/components/appNavigation.tsx`) and `App.tsx`. Nothing is added, renamed or removed.

Source of truth in code: `src/design/v12/app/routeMap.ts`. `tests/fixtures/v12-shell.cases.tsx` fails if any registry destination is missing from the sidebar, from the mobile bar + More menu, or from the command menu.

## How the app routes today

`App.tsx` keeps one `activeTab` state. The URL changes only for Administration (`/admin`); every other destination is in-memory state on `/`. AI Tutor modes are a second piece of state (`selectedAiModule`) set through `onNavigate('ai', module)`.

## Destinations

| ID | Name (RU / KK / EN) | Registry group | Desktop sidebar (≥ 1024 px) | Mobile bar (< 1024 px) | More menu | Command menu (Ctrl/⌘ K) | Access |
|---|---|---|---|---|---|---|---|
| `home` | Главная / Басты бет / Dashboard | Learn | ✓ | **Tab 1** | ✓ | ✓ | everyone |
| `roadmap` | Обучение и книги / Оқу және кітаптар / Learning & books | Learn | ✓ | **Tab 2** ("Обучение / Оқу / Learn") | ✓ | ✓ | everyone |
| `ai` | ИИ-Тьютор / ЖИ-Тьютор / AI Tutor | Engineering workspace | ✓ | **Tab 3** ("Тьютор / Тьютор / Tutor") | ✓ | ✓ | everyone (saving needs sign-in) |
| `quests` | Квесты / Квесттер / Quests | Learn | ✓ | **Tab 4** | ✓ | ✓ | everyone |
| `documents` | Документы и изображения / Құжаттар мен суреттер / Documents & images | Engineering workspace | ✓ | — | ✓ | ✓ | everyone (owner-only data) |
| `projects` | Проекты / Жобалар / Projects | Collaborate | ✓ | — | ✓ | ✓ | everyone |
| `engimatch` | EngiMatch | Collaborate | ✓ | — | ✓ | ✓ | everyone |
| `messages` | Сообщения / Хабарламалар / Messages | Collaborate | ✓ | — | ✓ | ✓ | everyone |
| `leaderboard` | Таблица лидеров / Көшбасшылар / Leaderboard | Account | ✓ | — | ✓ | ✓ | everyone |
| `profile` | Профиль / Профиль / Profile | Account | ✓ | — | ✓ | ✓ | everyone; also the header account button |
| `admin` (`/admin`) | Администрирование / Әкімшілендіру / Administration | Account | ✓ only if signed in **and** `showAdmin` | — | same rule | same rule | existing App + backend authorization unchanged |

The mobile bar's fifth slot is **More** (Ещё / Тағы / More). It opens a bottom sheet with all authorized destinations grouped as in the sidebar, including the four tab destinations. More is shown as active only when the current destination is not one of the four tabs.

## Entry points that are not destinations

| Entry | Where in V12 | Behaviour |
|---|---|---|
| AI Tutor modes: Tutor, MaterialSwap, PatentCraft, EngiLegal, EngiMatch (`selectedAiModule`) | Dashboard "Engineering tools" row, and the existing mode switcher inside the Tutor page (unchanged). The command menu opens the Tutor itself, because App passes the shell only `onSelectTab`, not the module handler | `onNavigate('ai', module)`, the existing handler. No new route. |
| Resume a saved conversation | Dashboard "Continue" card and Recent work rows | Existing `resumeChat` adapter (sessionStorage key + `onNavigate('ai', module)`) |
| Sign in / account | Header account button | Existing `onOpenProfile`: Profile when signed in, otherwise the existing AuthModal |
| Beta feedback | Header feedback button (signed-in only) | Existing `onOpenFeedback` → BetaFeedbackModal |
| Language | Header language menu (all widths) and command menu | Existing `onSetLang` |
| Theme | Header button (all widths) and command menu | V12-only preference `engineerus:ui:v12:theme` |
| Quick jump (Ctrl/⌘ K) | Sidebar search field (desktop), header search icon (< 1024 px), "Search" in More | Shell-only; navigates with the existing `onSelectTab` |
| Beta onboarding steps | Dashboard onboarding panel | Existing destinations (profile, ai, quests, projects) and complete/retry callbacks |
| Footer | Under every page | Original footer markup and content kept |

No route is lost: 11 of 11 registry destinations, the `/admin` path rule and all five Tutor modes are reachable on desktop and on mobile.

## "Workspace" and "Learning"

- **Workspace is not a route.** "Engineering workspace" is the name of a sidebar group containing AI Tutor and Documents. Engineering problems are solved in the AI Tutor (`ai`). A separate Workspace screen with problem, diagram, steps and hints would be a new product feature that needs a verified server contract, which does not exist yet. It is not built in Phase 2.
- **Proposal (implemented, one-line revert):** move from 4 to 5 mobile slots: **Home · Learn · Tutor · Quests · More**.
  - The Tutor is the problem-solving entry and keeps its tab.
  - Learning & books (`roadmap`) becomes a tab, because learning is the core loop and it was previously two taps deep.
  - The mobile bar height and safe-area offsets are unchanged, so the existing Tutor composer offsets still apply.
  - All five labels fit at 12 px in RU, KK and EN at 320 px wide.
  - To revert to four tabs, remove `'roadmap'` from `MOBILE_PRIMARY` in `routeMap.ts`.
- When a real Workspace route exists, it should replace **Tutor** as tab 3 and keep the Tutor reachable inside it.
