# V12 route map

Every destination the current application can show, and where it lives in the V12 shell. The shell only presents navigation: destination IDs, labels, icons, permissions and handlers come from the existing registry (`src/components/appNavigation.tsx`) and `App.tsx`. Nothing is added, renamed or removed.

Source of truth in code: `src/design/v12/app/routeMap.ts`. `tests/fixtures/v12-shell.cases.tsx` fails if any registry destination is missing from the sidebar, from the mobile bar + More menu, or from the command menu.

## How the app routes today

`App.tsx` keeps one `activeTab` state. The URL changes only for Administration (`/admin`); every other destination is in-memory state on `/`. AI Tutor modes are a second piece of state (`selectedAiModule`) set through `onNavigate('ai', module)`.

## Destinations

| ID | Name (RU / KK / EN) | Registry group | Desktop sidebar (≥ 1024 px) | Mobile bar (< 1024 px) | More menu | Command menu (Ctrl/⌘ K) | Access |
|---|---|---|---|---|---|---|---|
| `home` | Главная / Басты бет / Dashboard | Learn | ✓ | **Tab 1** ("Главная / Басты бет / Home") | ✓ | ✓ | everyone |
| `roadmap` | Обучение и книги / Оқу және кітаптар / Learning & books | Learn | ✓ | — (in More) | ✓ | ✓ | everyone |
| `ai` | ИИ-Тьютор / ЖИ-Тьютор / AI Tutor | Engineering workspace | ✓ | **Tab 3** ("Тьютор / Тьютор / Tutor") | ✓ | ✓ | everyone (saving needs sign-in) |
| `quests` | Квесты / Квесттер / Quests | Learn | ✓ | **Tab 2** | ✓ | ✓ | everyone |
| `documents` | Документы и изображения / Құжаттар мен суреттер / Documents & images | Engineering workspace | ✓ | — | ✓ | ✓ | everyone (owner-only data) |
| `projects` | Проекты / Жобалар / Projects | Collaborate | ✓ | — | ✓ | ✓ | everyone |
| `engimatch` | EngiMatch | Collaborate | ✓ | — | ✓ | ✓ | everyone |
| `messages` | Сообщения / Хабарламалар / Messages | Collaborate | ✓ | — | ✓ | ✓ | everyone |
| `leaderboard` | Таблица лидеров / Көшбасшылар / Leaderboard | Account | ✓ | — | ✓ | ✓ | everyone |
| `profile` | Профиль / Профиль / Profile | Account | ✓ | — | ✓ | ✓ | everyone; also the header account button |
| `admin` (`/admin`) | Администрирование / Әкімшілендіру / Administration | Account | ✓ only if signed in **and** `showAdmin` | — | same rule | same rule | existing App + backend authorization unchanged |

The mobile bar has exactly four slots: **Home · Quests · Tutor · More** (owner decision, 2026-12-16). **More** (Ещё / Тағы / More) opens a bottom sheet with all authorized destinations grouped as in the sidebar, including the three tab destinations. More is shown as active whenever the current destination is not Home, Quests or Tutor (for example Learning & books).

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

- **Workspace is not a route.** "Engineering workspace" is the name of a sidebar group containing AI Tutor and Documents. Engineering problems are solved in the AI Tutor (`ai`), which keeps its mobile tab. A separate Workspace screen would be a new product feature that needs a verified server contract; it is not built.
- **Mobile tabs (owner decision):** exactly four, Home · Quests · Tutor · More. A five-slot variant with Learning & books as a tab was tried in Phase 2 and withdrawn at owner review. Learning & books (`roadmap`) stays reachable from the desktop sidebar, the More sheet and the Ctrl/⌘ K command menu.
