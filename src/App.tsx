import React, { lazy, Suspense, useState, useEffect, useRef, useCallback } from 'react';
import { UserProfile, Language, Quest, CanonicalUser } from './types';
import { TRANSLATIONS, QUESTS } from './data';
import { verifySystemIntegrity } from './utils/integrity';
import { Header } from './components/Header';
import type { ApplicationChrome } from './components/applicationChrome';
import type { TutorController } from './components/tutorController';
import type { DocumentsController, ImagesController } from './components/libraryController';
import type { EngiMatchController, ProjectsController, RecruitmentController, RequestsController } from './components/collabController';
import type { ChatController } from './components/chatController';
import type { LeaderboardController, ProfileController } from './components/profileController';
import type { AuthController, FeedbackController } from './components/authController';
import type { AdminController } from './components/adminController';
import { AppSidebar } from './components/AppSidebar';
import { BottomNav } from './components/BottomNav';
import { AuthModal } from './components/AuthModal';
import type { AiDocument } from './documents/documentApi';
import type { AiImage } from './images/imageApi';
import { DraftingCompass, Zap, ArrowRight, ShieldCheck, Cpu } from 'lucide-react';
import mascotImg from './assets/images/eq_robot_mascot_1784719916472.jpg';
import { useAuth } from './auth/AuthContext';
import { apiFetch } from './utils/api';
import { BetaOnboardingCard } from './components/BetaOnboardingCard';
import { BetaFeedbackModal } from './components/BetaFeedbackModal';
import { GamificationPanel } from './components/GamificationPanel';
import { loadGamification, type GamificationState } from './gamification/gamificationApi';
import { ErrorState, LoadingState } from './components/ui';
import {
  buildUrlForPath,
  resolveInitialLanguage,
  syncDocumentLanguage,
  syncManualLanguageToUrl,
} from './language';
import { loadAdminAccess } from './admin/adminApi';
import {
  completeBetaOnboarding,
  loadBetaState,
  recordBetaView,
  startBetaOnboarding,
  type BetaFeedbackInput,
  type BetaParticipant,
} from './beta/betaApi';

const ProfileStats = lazy(() => import('./components/ProfileStats').then(({ ProfileStats: component }) => ({ default: component })));
const QuestsTab = lazy(() => import('./components/QuestsTab').then(({ QuestsTab: component }) => ({ default: component })));
const LeaderboardTab = lazy(() => import('./components/LeaderboardTab').then(({ LeaderboardTab: component }) => ({ default: component })));
const AIAssistantTab = lazy(() => import('./components/AIAssistantTab').then(({ AIAssistantTab: component }) => ({ default: component })));
const RoadmapBooksTab = lazy(() => import('./components/RoadmapBooksTab').then(({ RoadmapBooksTab: component }) => ({ default: component })));
const ProfileTab = lazy(() => import('./components/ProfileTab').then(({ ProfileTab: component }) => ({ default: component })));
const ProjectsTab = lazy(() => import('./components/ProjectsTab').then(({ ProjectsTab: component }) => ({ default: component })));
const EngiMatchTab = lazy(() => import('./components/EngiMatchTab').then(({ EngiMatchTab: component }) => ({ default: component })));
const DirectChatTab = lazy(() => import('./components/DirectChatTab').then(({ DirectChatTab: component }) => ({ default: component })));
const DocumentsTab = lazy(() => import('./components/DocumentsTab').then(({ DocumentsTab: component }) => ({ default: component })));
const AdminTab = lazy(() => import('./components/AdminTab').then(({ AdminTab: component }) => ({ default: component })));

const GUEST_USER: UserProfile = {
  id: 'guest',
  username: 'Студент_Инженер',
  xp: 0,
  level: 1,
  streak: 0,
  completed_quests: [],
  achievements: [],
  requests_count: 0,
  material_count: 0,
  patent_count: 0,
  modules_used: [],
  preferred_lang: 'ru',
};

type QuestStateResponse = {
  quests: Array<{
    id: string;
    name: Partial<Record<Language, string>>;
    description: Partial<Record<Language, string>>;
    reward_label: Partial<Record<Language, string>>;
    xp_reward: number;
  }>;
  completed_quests: string[];
};

function mapQuestDefinitions(definitions: QuestStateResponse['quests']): Record<string, Quest> {
  return Object.fromEntries(definitions.map((definition) => [definition.id, {
    id: definition.id,
    name: definition.name.ru || definition.id,
    name_kk: definition.name.kk || definition.name.ru || definition.id,
    name_en: definition.name.en || definition.name.ru || definition.id,
    desc: definition.description.ru || '',
    desc_kk: definition.description.kk || definition.description.ru || '',
    desc_en: definition.description.en || definition.description.ru || '',
    xp: definition.xp_reward,
    reward: definition.reward_label.ru || '',
    reward_kk: definition.reward_label.kk || definition.reward_label.ru || '',
    reward_en: definition.reward_label.en || definition.reward_label.ru || '',
  }]));
}

export default function App({ chrome }: { chrome?: ApplicationChrome } = {}) {
  // V12 presentation adapter. Supplied only by the V12 entry (UI flag, see src/uiMode.ts) or the
  // localhost DEV preview; the legacy entry passes no chrome and keeps its original tree.
  const v11Chrome = chrome;
  const HeaderComponent = v11Chrome?.Header ?? Header;
  const SidebarComponent = v11Chrome?.Sidebar ?? AppSidebar;
  const BottomNavComponent = v11Chrome?.BottomNav ?? BottomNav;
  const FooterComponent = v11Chrome?.Footer ?? React.Fragment;
  const QuestsPage = v11Chrome?.Quests;
  const LearningPage = v11Chrome?.Learning;
  const TutorPage = v11Chrome?.Tutor;
  const LibraryPage = v11Chrome?.Library;
  const LibraryImagesView = v11Chrome?.LibraryImages;
  const ProjectsPage = v11Chrome?.Projects;
  const ProjectRecruitmentView = v11Chrome?.ProjectRecruitment;
  const ProjectRequestsView = v11Chrome?.ProjectRequests;
  const EngiMatchPage = v11Chrome?.EngiMatch;
  const MessagesPage = v11Chrome?.Messages;
  const ProfilePage = v11Chrome?.Profile;
  const LeaderboardPage = v11Chrome?.Leaderboard;
  const AuthDialogView = v11Chrome?.AuthDialog;
  const FeedbackDialogView = v11Chrome?.FeedbackDialog;
  const AdminPage = v11Chrome?.Admin;
  const AdminGateView = v11Chrome?.AdminGate;
  const auth = useAuth();
  const [lang, setLang] = useState<Language>(() => resolveInitialLanguage(window.location.search, localStorage.getItem('lang')));

  const [activeTab, setActiveTab] = useState<string>(() => window.location.pathname === '/admin' ? 'admin' : 'home');
  // DEV-only V12 collaboration pages replace the legacy layout for these tabs.
  const collabV12 = Boolean((ProjectsPage && ProjectRecruitmentView && ProjectRequestsView && activeTab === 'projects') || (EngiMatchPage && activeTab === 'engimatch'));
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [betaParticipant, setBetaParticipant] = useState<BetaParticipant | null>(null);
  const [betaParticipantStatus, setBetaParticipantStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [betaCompleting, setBetaCompleting] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [adminAccess, setAdminAccess] = useState<'idle' | 'loading' | 'allowed' | 'denied' | 'error'>('idle');
  const [aiDocument, setAiDocument] = useState<{ id: string; name: string } | null>(null);
  const [aiImages, setAiImages] = useState<Array<{ id: string; name: string }>>([]);
  const trackedBetaViews = useRef(new Set<string>());
  const betaLoadAttempt = useRef(0);
  const adminAccessAttempt = useRef(0);

  const [user, setUser] = useState<UserProfile>(GUEST_USER);
  const [account, setAccount] = useState<CanonicalUser | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);
  const [quests, setQuests] = useState<Record<string, Quest>>(QUESTS);
  const [gamification, setGamification] = useState<GamificationState | null>(null);
  const [gamificationStatus, setGamificationStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    // Mandatory attribution token verification check
    verifySystemIntegrity(t.attributionCaption);
  }, [lang, t]);
  const featureLoadingLabel = lang === 'ru'
    ? 'Открываем раздел…'
    : lang === 'kk'
      ? 'Бөлім ашылуда…'
      : 'Opening workspace…';

  useEffect(() => {
    syncDocumentLanguage(lang);
    localStorage.setItem('lang', lang);
  }, [lang]);

  useEffect(() => {
    const handlePopState = () => {
      setActiveTab(window.location.pathname === '/admin' ? 'admin' : 'home');
      setLang(resolveInitialLanguage(window.location.search, localStorage.getItem('lang')));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (activeTab === 'admin' && window.location.pathname !== '/admin') {
      window.history.pushState(null, '', buildUrlForPath('/admin'));
    } else if (activeTab !== 'admin' && window.location.pathname === '/admin') {
      window.history.pushState(null, '', buildUrlForPath('/'));
    }
  }, [activeTab]);

  const handleSetLanguage = useCallback((language: Language) => {
    syncManualLanguageToUrl(language);
    setLang(language);
  }, []);

  useEffect(() => {
    if (auth.loading) return;
    if (!auth.user) {
      setUser(GUEST_USER);
      setAccount(null);
      setAiDocument(null);
      setAiImages([]);
      setAccountLoading(false);
      setQuests(QUESTS);
      setGamification(null);
      setGamificationStatus('idle');
      return;
    }

    let active = true;
    setAccountLoading(true);
    setGamificationStatus('loading');
    setQuests({});
    apiFetch('/api/me/daily-activity', { method: 'POST' })
      .then(() => Promise.all([
        loadGamification()
          .then((gamificationState) => {
            if (active) {
              setGamification(gamificationState);
              setGamificationStatus('ready');
            }
          })
          .catch(() => { if (active) setGamificationStatus('error'); }),
        apiFetch<CanonicalUser>('/api/me'),
        apiFetch<QuestStateResponse>('/api/quests'),
      ]))
      .then(([, { profile, private_settings, progress, completed_quests }, questState]) => {
        if (!active) return;
        const canonical = { profile, private_settings, progress, completed_quests };
        setAccount(canonical);
        setAccountLoading(false);
        setQuests(mapQuestDefinitions(questState.quests));
        setUser({
          id: profile.id,
          username: profile.username || profile.display_name || 'Engineer',
          xp: progress.total_xp,
          level: progress.level,
          streak: progress.streak_days,
          completed_quests: completed_quests.length > 0
            ? completed_quests
            : questState.completed_quests,
          achievements: [],
          requests_count: progress.requests_count,
          material_count: progress.material_count,
          patent_count: progress.patent_count,
          modules_used: progress.modules_used,
          preferred_lang: private_settings.preferred_lang,
        });
      })
      .catch(() => {
        if (active) {
          setAccountLoading(false);
          setGamificationStatus((status) => status === 'loading' ? 'error' : status);
        }
      });

    return () => { active = false; };
  }, [auth.loading, auth.user]);

  const checkAdminAccess = useCallback(async () => {
    const attempt = ++adminAccessAttempt.current;
    if (!auth.user) {
      setAdminAccess('idle');
      return;
    }
    setAdminAccess('loading');
    try {
      const allowed = await loadAdminAccess();
      if (adminAccessAttempt.current === attempt) setAdminAccess(allowed ? 'allowed' : 'denied');
    } catch {
      if (adminAccessAttempt.current === attempt) setAdminAccess('error');
    }
  }, [auth.user]);

  useEffect(() => { if (!auth.loading) void checkAdminAccess(); }, [auth.loading, checkAdminAccess]);

  const loadBetaParticipant = useCallback(async () => {
    const attempt = ++betaLoadAttempt.current;
    setBetaParticipantStatus('loading');
    try {
      let participant = await loadBetaState();
      if (!participant.onboarding_started_at && !participant.onboarding_completed_at) {
        participant = await startBetaOnboarding();
      }
      if (betaLoadAttempt.current !== attempt) return;
      setBetaParticipant(participant);
      setBetaParticipantStatus('ready');
    } catch {
      if (betaLoadAttempt.current === attempt) setBetaParticipantStatus('error');
    }
  }, []);

  useEffect(() => {
    if (auth.loading) return;
    if (!auth.user) {
      betaLoadAttempt.current += 1;
      setBetaParticipant(null);
      setBetaParticipantStatus('idle');
      trackedBetaViews.current.clear();
      return;
    }
    void loadBetaParticipant();
    return () => { betaLoadAttempt.current += 1; };
  }, [auth.loading, auth.user, loadBetaParticipant]);

  useEffect(() => {
    if (!auth.user) return;
    const eventName = activeTab === 'engimatch' ? 'engimatch_viewed'
      : activeTab === 'messages' ? 'direct_chat_opened'
      : null;
    if (!eventName) return;
    const key = `${auth.user.id}:${eventName}`;
    if (trackedBetaViews.current.has(key)) return;
    trackedBetaViews.current.add(key);
    recordBetaView(eventName).catch(() => trackedBetaViews.current.delete(key));
  }, [activeTab, auth.user]);

  const [selectedAiModule, setSelectedAiModule] = useState<string>('tutor');
  const [selectedDirectConversation, setSelectedDirectConversation] = useState<string | null>(null);

  const handleNavigateToQuest = (tab: string, module?: string) => {
    setActiveTab(tab);
    if (module) {
      setSelectedAiModule(module);
    }
  };

  const handleUpdateUser = (updated: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...updated }));
    if (auth.user && (updated.xp !== undefined || updated.level !== undefined)) {
      loadGamification().then(setGamification).catch(() => undefined);
    }
  };

  useEffect(() => {
    if (!auth.user || activeTab !== 'home' || accountLoading) return;
    const timeout = window.setTimeout(() => {
      loadGamification().then((state) => {
        setGamification(state);
        setGamificationStatus('ready');
        setUser((previous) => ({
          ...previous,
          xp: state.progression.total_xp,
          level: state.progression.level,
          streak: state.streak.current,
        }));
      }).catch(() => setGamificationStatus('error'));
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [activeTab, accountLoading, auth.user]);

  const completeOnboarding = async () => {
    setBetaCompleting(true);
    try { setBetaParticipant(await completeBetaOnboarding()); }
    catch { /* keep the checklist visible so the tester can retry safely */ }
    finally { setBetaCompleting(false); }
  };

  const betaProductArea: BetaFeedbackInput['product_area'] = activeTab === 'home' ? 'dashboard'
    : activeTab === 'ai' ? 'ai_tutor'
    : activeTab === 'leaderboard' || activeTab === 'roadmap' || activeTab === 'admin' ? 'other'
    : activeTab as BetaFeedbackInput['product_area'];

  const handleCompleteQuest = async (questId: string) => {
    try {
      const data = await apiFetch<Record<string, unknown>>('/api/quests/complete', {
        method: 'POST',
        body: JSON.stringify({ quest_id: questId }),
      });
      if (data.status === 'ok') {
        setUser((prev) => {
          const quest = quests[questId];
          const newBadge = quest ? quest.reward : null;
          const serverAchievements = Array.isArray(data.achievements)
            ? data.achievements.filter((value): value is string => typeof value === 'string')
            : null;
          const updatedAchievements = serverAchievements || (
            newBadge && !prev.achievements.includes(newBadge)
              ? [...prev.achievements, newBadge]
              : prev.achievements
          );

          return {
            ...prev,
            xp: Number(data.total_xp ?? prev.xp),
            level: Number(data.level ?? prev.level),
            completed_quests: Array.isArray(data.completed_quests)
              ? data.completed_quests.filter((value): value is string => typeof value === 'string')
              : Array.from(new Set([...prev.completed_quests, questId])),
            achievements: updatedAchievements,
          };
        });
        loadGamification().then(setGamification).catch(() => undefined);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className={v11Chrome ? "eq-app v11-shell" : "eq-app"}>
      {/* Top Header */}
      <HeaderComponent
        user={user}
        lang={lang}
        onSetLang={handleSetLanguage}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenProfile={() => auth.user ? setActiveTab('profile') : setIsAuthOpen(true)}
        authenticated={Boolean(auth.user)}
        {...(v11Chrome ? { authLoading: auth.loading, accountLoading } : {})}
        onOpenFeedback={() => setFeedbackOpen(true)}
      />

      <div className="eq-app__body">
        <SidebarComponent {...(v11Chrome ? { authenticated: Boolean(auth.user) } : {})} activeTab={activeTab} language={lang} onSelectTab={setActiveTab} showAdmin={adminAccess === 'allowed'} />
        <div className="eq-app__column">
      <main id={v11Chrome ? "v11-main" : undefined} tabIndex={v11Chrome ? -1 : undefined} className={`eq-app__main space-y-5 md:space-y-8${activeTab === 'ai' ? ' eq-app__main--workspace' : ''}${v11Chrome?.Dashboard && activeTab === 'home' ? ' v11-dashboard-main' : ''}${(QuestsPage && activeTab === 'quests') || (LearningPage && activeTab === 'roadmap') || (LibraryPage && activeTab === 'documents') || collabV12 || (ProfilePage && activeTab === 'profile') || (LeaderboardPage && activeTab === 'leaderboard') || (AdminGateView && activeTab === 'admin') ? ' v12-page-main' : ''}${TutorPage && activeTab === 'ai' ? ' v12-tutor-main' : ''}${MessagesPage && activeTab === 'messages' ? ' v12-chat-main' : ''}`}>
        {/* User Profile Stats Header Bar (Incorporating exact design from screenshot) */}
        {activeTab !== 'profile' && activeTab !== 'home' && activeTab !== 'messages' && activeTab !== 'ai' && !(QuestsPage && activeTab === 'quests') && !(LearningPage && activeTab === 'roadmap') && !(LibraryPage && activeTab === 'documents') && !collabV12 && !(LeaderboardPage && activeTab === 'leaderboard') && !(AdminGateView && activeTab === 'admin') && (
          <div className="eq-context-stats">
            <Suspense fallback={<LoadingState label={featureLoadingLabel} />}>
              <ProfileStats user={user} lang={lang} onNavigateToQuest={handleNavigateToQuest} />
            </Suspense>
          </div>
        )}

        {/* Tab Content Routing */}
        {activeTab === 'home' && (v11Chrome?.Dashboard ? <v11Chrome.Dashboard
          user={user} lang={lang} authenticated={Boolean(auth.user)} userId={auth.user?.id ?? null} authLoading={auth.loading}
          account={account} accountLoading={accountLoading} gamification={gamification} gamificationStatus={gamificationStatus} quests={quests}
          betaParticipant={betaParticipant} betaStatus={betaParticipantStatus} betaCompleting={betaCompleting}
          onNavigate={handleNavigateToQuest} onRequireAuth={() => setIsAuthOpen(true)} onRetryOnboarding={() => void loadBetaParticipant()} onCompleteOnboarding={() => void completeOnboarding()}
        /> : (
          <div className="space-y-4 sm:space-y-6 animate-fade-in">
            {auth.user && gamification && <GamificationPanel state={gamification} language={lang} onNavigate={setActiveTab} />}
            {auth.user && !gamification && gamificationStatus === 'loading' && <LoadingState label={lang === 'ru' ? 'Загружаем инженерный прогресс…' : lang === 'kk' ? 'Инженерлік прогресс жүктелуде…' : 'Loading engineering progress…'} />}
            {auth.user && !gamification && gamificationStatus === 'error' && <ErrorState
              title={lang === 'ru' ? 'Не удалось загрузить прогресс' : lang === 'kk' ? 'Прогресті жүктеу мүмкін болмады' : 'Could not load progress'}
              description={lang === 'ru' ? 'Основные разделы доступны. Обновите страницу, чтобы повторить попытку.' : lang === 'kk' ? 'Негізгі бөлімдер қолжетімді. Қайталап көру үшін бетті жаңартыңыз.' : 'Core features remain available. Refresh the page to try again.'}
            />}
            {auth.user && betaParticipantStatus === 'loading' && !betaParticipant && <LoadingState
              label={lang === 'ru' ? 'Загружаем шаги знакомства…' : lang === 'kk' ? 'Танысу қадамдары жүктелуде…' : 'Loading getting-started steps…'}
            />}
            {auth.user && betaParticipantStatus === 'error' && <ErrorState
              title={lang === 'ru' ? 'Не удалось загрузить знакомство с продуктом' : lang === 'kk' ? 'Өніммен танысу қадамдарын жүктеу мүмкін болмады' : 'Could not load getting-started steps'}
              description={lang === 'ru' ? 'Ваш прогресс не изменён. Повторите загрузку, когда соединение восстановится.' : lang === 'kk' ? 'Прогресіңіз өзгерген жоқ. Байланыс қалпына келгенде қайта жүктеп көріңіз.' : 'Your progress was not changed. Try loading again when the connection recovers.'}
              action={<button type="button" className="eq-button eq-button--secondary" onClick={() => void loadBetaParticipant()}>
                {lang === 'ru' ? 'Повторить' : lang === 'kk' ? 'Қайталау' : 'Retry'}
              </button>}
            />}
            {auth.user && betaParticipant && !betaParticipant.onboarding_completed_at && <BetaOnboardingCard
              lang={lang} completing={betaCompleting} onNavigate={setActiveTab} onComplete={completeOnboarding}
            />}
            {!auth.user && <section className="eq-home-hero" aria-labelledby="engineerus-intro-title">
              <div className="eq-home-hero__grid">
                <div className="eq-home-hero__copy">
                  <div className="eq-home-hero__tag">
                    <DraftingCompass aria-hidden="true" />
                    <span>{t.heroTag}</span>
                  </div>
                  <h1 id="engineerus-intro-title">
                    Engineerus Quest
                  </h1>
                  <p>{t.heroDesc}</p>
                  <div className="eq-home-hero__actions">
                    <button
                      type="button"
                      onClick={() => setActiveTab('ai')}
                      className="eq-button eq-button--primary"
                    >
                      <span>{t.startLearning}</span>
                      <ArrowRight aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('quests')}
                      className="eq-button eq-button--secondary"
                    >
                      {t.engineeringQuests}
                    </button>
                  </div>
                </div>
                <div className="eq-home-hero__figure">
                  <span aria-hidden="true">01 — STUDY / BUILD / VERIFY</span>
                  <img src={mascotImg} alt="Engineerus robot assistant" />
                </div>
              </div>
            </section>}

            <div className="eq-home-links" aria-label={lang === 'ru' ? 'Основные возможности' : lang === 'kk' ? 'Негізгі мүмкіндіктер' : 'Core areas'}>
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className="eq-home-link"
              >
                <span className="eq-home-link__index">01</span>
                <span className="eq-home-link__icon"><Cpu aria-hidden="true" /></span>
                <span className="eq-home-link__copy"><strong>{t.tutorModuleTitle}</strong><small>{t.tutorModuleDesc}</small></span>
                <ArrowRight aria-hidden="true" className="eq-home-link__arrow" />
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('quests')}
                className="eq-home-link"
              >
                <span className="eq-home-link__index">02</span>
                <span className="eq-home-link__icon is-reward"><Zap aria-hidden="true" /></span>
                <span className="eq-home-link__copy"><strong>{t.questsModuleTitle}</strong><small>{t.questsModuleDesc}</small></span>
                <ArrowRight aria-hidden="true" className="eq-home-link__arrow" />
              </button>

              <div className="eq-home-link eq-home-link--static">
                <span className="eq-home-link__index">03</span>
                <span className="eq-home-link__icon is-safe"><ShieldCheck aria-hidden="true" /></span>
                <span className="eq-home-link__copy"><strong>{t.progressModuleTitle}</strong><small>{t.progressModuleDesc}</small></span>
              </div>
            </div>
          </div>
        ))}

        <Suspense fallback={<LoadingState label={featureLoadingLabel} />}>
        {activeTab === 'quests' && QuestsPage && (
          <QuestsPage
            user={user} lang={lang} authenticated={Boolean(auth.user)} authLoading={auth.loading} accountLoading={accountLoading} account={account}
            quests={quests} gamification={gamification} gamificationStatus={gamificationStatus}
            onCompleteQuest={handleCompleteQuest} onNavigate={handleNavigateToQuest} onRequireAuth={() => setIsAuthOpen(true)}
          />
        )}
        {activeTab === 'quests' && !QuestsPage && (
          <QuestsTab
            user={user}
            quests={quests}
            lang={lang}
            onCompleteQuest={handleCompleteQuest}
            onNavigateToQuest={handleNavigateToQuest}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardTab user={user} lang={lang}
            {...(LeaderboardPage ? { renderV12: (controller: LeaderboardController) => <LeaderboardPage controller={controller} authenticated={Boolean(auth.user)} onRequireAuth={() => setIsAuthOpen(true)} /> } : {})} />
        )}

        {activeTab === 'ai' && (
          <AIAssistantTab
            key={auth.user?.id ?? 'signed-out-ai'}
            user={user}
            authenticatedUserId={auth.user?.id ?? null}
            lang={lang}
            onUpdateUser={handleUpdateUser}
            onCompleteQuest={handleCompleteQuest}
            initialModule={selectedAiModule}
            documentContext={aiDocument}
            onClearDocumentContext={() => setAiDocument(null)}
            onSelectDocumentContext={setAiDocument}
            imageContext={aiImages}
            onClearImageContext={() => setAiImages([])}
            onSelectImageContext={setAiImages}
            {...(TutorPage ? { renderV12: (controller: TutorController) => <TutorPage controller={controller} onNavigate={handleNavigateToQuest} onRequireAuth={() => setIsAuthOpen(true)} /> } : {})}
          />
        )}

        {activeTab === 'roadmap' && (LearningPage
          ? <LearningPage lang={lang} onNavigate={handleNavigateToQuest} />
          : <RoadmapBooksTab lang={lang} />)}

        {activeTab === 'profile' && (
          <ProfileTab
            account={account}
            authenticated={Boolean(auth.user)}
            loading={accountLoading || auth.loading}
            lang={lang}
            onRequireAuth={() => setIsAuthOpen(true)}
            onSignOut={auth.signOut}
            {...(ProfilePage ? { renderV12: (controller: ProfileController) => <ProfilePage controller={controller} gamification={gamification} gamificationStatus={gamificationStatus} onNavigate={(tab) => handleNavigateToQuest(tab)} /> } : {})}
            onAccountChange={(updatedAccount) => {
              setAccount(updatedAccount);
              setUser((current) => ({
                ...current,
                username: updatedAccount.profile.username || updatedAccount.profile.display_name || 'Engineer',
                xp: updatedAccount.progress.total_xp,
                level: updatedAccount.progress.level,
                streak: updatedAccount.progress.streak_days,
                preferred_lang: updatedAccount.private_settings.preferred_lang,
              }));
            }}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsTab
            authenticated={Boolean(auth.user)}
            lang={lang}
            onRequireAuth={() => setIsAuthOpen(true)}
            onOpenConversation={(conversationId) => { setSelectedDirectConversation(conversationId); setActiveTab('messages'); }}
            {...(ProjectsPage && ProjectRecruitmentView && ProjectRequestsView ? { renderV12: {
              projects: (controller: ProjectsController) => <ProjectsPage controller={controller} />,
              recruitment: (controller: RecruitmentController) => <ProjectRecruitmentView controller={controller} />,
              requests: (controller: RequestsController) => <ProjectRequestsView controller={controller} />,
            } } : {})}
          />
        )}

        {activeTab === 'engimatch' && (
          <EngiMatchTab authenticated={Boolean(auth.user)} lang={lang} onRequireAuth={() => setIsAuthOpen(true)}
            {...(EngiMatchPage ? { renderV12: (controller: EngiMatchController) => <EngiMatchPage controller={controller} onNavigate={handleNavigateToQuest} /> } : {})} />
        )}

        {activeTab === 'messages' && (
          <DirectChatTab authenticated={Boolean(auth.user)} currentUserId={account?.profile.id ?? null} lang={lang}
            initialConversationId={selectedDirectConversation} onRequireAuth={() => setIsAuthOpen(true)}
            {...(MessagesPage ? { renderV12: (controller: ChatController) => <MessagesPage controller={controller} /> } : {})} />
        )}

        {activeTab === 'documents' && (
          <DocumentsTab authenticated={Boolean(auth.user)} lang={lang} onRequireAuth={() => setIsAuthOpen(true)}
            onUseWithTutor={(document: AiDocument) => { setAiDocument({ id: document.id, name: document.original_filename }); setSelectedAiModule('tutor'); setActiveTab('ai'); }}
            onUseImagesWithTutor={(images: AiImage[]) => { setAiImages(images.map((image) => ({ id: image.id, name: image.original_filename }))); setSelectedAiModule('tutor'); setActiveTab('ai'); }}
            {...(LibraryPage && LibraryImagesView ? {
              renderV12: (controller: DocumentsController, images: React.ReactNode) => <LibraryPage controller={controller} images={images} />,
              renderImagesV12: (controller: ImagesController) => <LibraryImagesView controller={controller} />,
            } : {})} />
        )}

        {/* V12 (DEV slot) only presents App's access states; AdminTab still mounts only when auth.user && allowed. */}
        {activeTab === 'admin' && AdminGateView && !(auth.user && adminAccess === 'allowed') && (
          <AdminGateView
            state={!auth.user ? 'guest' : adminAccess === 'loading' || adminAccess === 'idle' ? 'loading' : adminAccess === 'error' ? 'error' : 'denied'}
            lang={lang} onSignIn={() => setIsAuthOpen(true)} onRetry={() => void checkAdminAccess()}
          />
        )}
        {activeTab === 'admin' && !(AdminGateView && !(auth.user && adminAccess === 'allowed')) && (
          !auth.user ? <ErrorState title={lang === 'ru' ? 'Войдите в аккаунт' : lang === 'kk' ? 'Аккаунтқа кіріңіз' : 'Sign in required'} description={lang === 'ru' ? 'Административная панель доступна только после входа.' : lang === 'kk' ? 'Әкімшілік панельге кіру үшін аккаунтқа кіріңіз.' : 'The admin panel is available only after sign-in.'} action={<button type="button" className="eq-button eq-button--primary" onClick={() => setIsAuthOpen(true)}>{lang === 'ru' ? 'Войти' : lang === 'kk' ? 'Кіру' : 'Sign in'}</button>} />
            : adminAccess === 'loading' || adminAccess === 'idle' ? <LoadingState label={lang === 'ru' ? 'Проверяем доступ…' : lang === 'kk' ? 'Қолжетімділік тексерілуде…' : 'Checking access…'} />
              : adminAccess === 'allowed' ? <AdminTab lang={lang} currentUserId={auth.user.id}
                {...(AdminPage ? { renderV12: (controller: AdminController) => <AdminPage controller={controller} /> } : {})} />
                : adminAccess === 'error' ? <ErrorState title={lang === 'ru' ? 'Не удалось проверить доступ' : lang === 'kk' ? 'Қолжетімділікті тексеру мүмкін болмады' : 'Could not verify access'} action={<button type="button" className="eq-button eq-button--secondary" onClick={() => void checkAdminAccess()}>{lang === 'ru' ? 'Повторить' : lang === 'kk' ? 'Қайталау' : 'Try again'}</button>} />
                  : <ErrorState title={lang === 'ru' ? 'Нет доступа' : lang === 'kk' ? 'Қолжетімділік жоқ' : 'Access denied'} description={lang === 'ru' ? 'Для этого раздела нужна роль администратора.' : lang === 'kk' ? 'Бұл бөлім үшін әкімші рөлі қажет.' : 'An administrator role is required for this area.'} />
        )}
        </Suspense>

      </main>

      <FooterComponent>
      <footer className={`eq-footer${activeTab === 'ai' ? ' eq-footer--workspace' : ''}`}>
        <div className="eq-footer__inner">
          <p className="eq-footer__product">© 2026 Engineerus Quest • AI Learning Platform for Kazakhstan Engineering Students</p>
          <p className="eq-footer__institutions">
            Satbayev University • Nazarbayev University • AUES • KazNU • ENU • KBTU
          </p>
          <div className="eq-footer__credits">
            <p>
              {t.foundedBy}
            </p>
            <p>
              {t.attributionCaption}
            </p>
            {auth.user && <button type="button" onClick={() => setFeedbackOpen(true)}>
              {lang === 'ru' ? 'Сообщить о проблеме или отправить бета-отзыв' : lang === 'kk' ? 'Мәселе туралы хабарлау немесе бета-пікір жіберу' : 'Report a problem or send beta feedback'}
            </button>}
          </div>
        </div>
      </footer>
      </FooterComponent>
        </div>
      </div>

      <BottomNavComponent {...(v11Chrome ? { authenticated: Boolean(auth.user) } : {})} activeTab={activeTab} onSelectTab={setActiveTab} lang={lang} showAdmin={adminAccess === 'allowed'} />

      {/* Modals */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        lang={lang}
        {...(AuthDialogView ? { renderV12: (controller: AuthController) => <AuthDialogView controller={controller} /> } : {})}
      />

      <BetaFeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} lang={lang} productArea={betaProductArea}
        {...(FeedbackDialogView ? { renderV12: (controller: FeedbackController) => <FeedbackDialogView controller={controller} /> } : {})} />
    </div>
  );
}
