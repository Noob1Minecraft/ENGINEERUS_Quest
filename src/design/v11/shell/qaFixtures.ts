// Explicit localhost-only QA fixture. Never imported by the default entry or a production build.
import type { CanonicalUser, ChatSession, ChatMessage, Language } from '../../../types';
import type { GamificationState } from '../../../gamification/gamificationApi';
import type { AiDocument } from '../../../documents/documentApi';
import { reviewMode } from './reviewMode';
import { FIXTURE_COPY } from './fixtureCopy';
import { QUESTS } from '../../../data';
import type { Session, AuthChangeEvent } from '@supabase/supabase-js';
export async function installQaFixtures(role: 'guest' | 'user' | 'admin', language: Language) {
  if (!import.meta.env.DEV || !['localhost','127.0.0.1','[::1]'].includes(location.hostname)) throw new Error('QA fixtures require localhost DEV');
  const endpoint = new URL(import.meta.env.VITE_SUPABASE_URL || location.origin);
  if (endpoint.origin !== location.origin || (import.meta.env.VITE_API_URL || '').trim()) throw new Error('QA requires same-origin synthetic Supabase URL and empty API base');
  const review=reviewMode(import.meta.env.DEV,location.hostname,location.search);
  const copy=FIXTURE_COPY[language];
  const calls: Array<{ path: string; method: string }> = [];
  const dashboardState = new URLSearchParams(location.search).get('dashboardState');
  const stamp = '2026-12-13T00:00:00.000Z';
  const id = '00000000-0000-4000-8000-000000000011';
  const account: CanonicalUser = {
    profile: { id, username: copy.profile, display_name: copy.profile, avatar_url: null, university_name: null, primary_discipline: null, primary_discipline_id: null, bio: null, portfolio_url: null, available_for_projects: false, skills: [], tools: [], interests: [], languages: [], profile_visibility: 'private', portfolio_visibility: 'private', created_at: stamp, updated_at: stamp },
    private_settings: { preferred_lang: language, allow_project_invitations: false, allow_direct_messages: false, created_at: stamp, updated_at: stamp },
    progress: { total_xp: 0, level: 1, streak_days: 0, longest_streak: 0, requests_count: 0, material_count: 0, patent_count: 0, modules_used: [] }, completed_quests: [],
  };
  const gamification: GamificationState = { progression: { total_xp: 0, level: 1, xp_into_level: 0, xp_needed_for_next_level: 100, progress_percent: 0 }, streak: { current: 0, longest: 0, last_active_date: null, timezone: 'Asia/Almaty' }, daily_quests: [], weekly_quests: [], achievements: [], skills: [], quest_chains: [] };
  const chat: Omit<ChatSession,'messages'> = { id: '00000000-0000-4000-8000-000000000022', title: copy.current, module: 'tutor', createdAt: stamp, updatedAt: stamp };
  const messages: ChatMessage[] = [
    { id: 'qa-attempt', sender: 'user', text: copy.attempt, module: 'tutor', timestamp: stamp },
    { id: 'qa-hint', sender: 'ai', text: copy.hint, module: 'tutor', timestamp: stamp },
  ];
  const documents: AiDocument[] = [{ id: 'qa-document', original_filename: copy.document, file_type: 'pdf', mime_type: 'application/pdf', size_bytes: 1024, status: 'ready', page_count: 1, issue: null, created_at: stamp, processed_at: stamp }];
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.origin);
    if (url.origin !== location.origin) throw new Error('QA blocked non-local request');
    if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/auth/')) return nativeFetch(input,init);
    const method = init?.method || (input instanceof Request ? input.method : 'GET'); calls.push({ path: url.pathname, method });
    if (['/api/me','/api/chats','/api/gamification','/api/quests'].includes(url.pathname)) {
      if (dashboardState === 'loading') await new Promise(resolve => setTimeout(resolve,15000));
      if (dashboardState === 'error') return new Response(JSON.stringify({error:{code:'QA_UNAVAILABLE',message:'Synthetic offline state'}}),{status:503,headers:{'Content-Type':'application/json'}});
    }
    let payload: unknown; let status = 200;
    if (url.pathname === '/api/me') payload = account;
    else if (url.pathname === '/api/me/daily-activity' || url.pathname.startsWith('/api/beta/events')) payload = {};
    else if (url.pathname === '/api/gamification') payload = { gamification };
    else if (url.pathname === '/api/quests') payload = { quests: dashboardState==='returning'?Object.values(QUESTS).slice(0,2).map(quest=>({ id:quest.id, name:{ru:quest.name,kk:quest.name_kk,en:quest.name_en}, description:{ru:quest.desc,kk:quest.desc_kk,en:quest.desc_en}, reward_label:{ru:quest.reward,kk:quest.reward_kk,en:quest.reward_en},xp_reward:quest.xp })):[], completed_quests: [] };
    else if (url.pathname.startsWith('/api/beta/')) payload = { participant: { status: 'active', cohort: 'qa-synthetic', source: 'localhost', onboarding_started_at: stamp, onboarding_completed_at: stamp, created_at: stamp, updated_at: stamp } };
    else if (url.pathname === '/api/admin/access') payload = { is_admin: role === 'admin' };
    else if (url.pathname === '/api/admin/feedback') payload = { feedback: [] };
    else if (url.pathname === '/api/admin/admins') payload = { admins: [] };
    else if (url.pathname === '/api/profile-taxonomies') payload = { disciplines: [], skills: [], tools: [], interests: [] };
    else if (url.pathname === '/api/chats') payload = method === 'GET' ? { items: dashboardState==='new'?[]:dashboardState==='returning'?[chat,{...chat,id:'00000000-0000-4000-8000-000000000023',title:copy.material,module:'material',updatedAt:'2026-12-12T12:00:00.000Z'},{...chat,id:'00000000-0000-4000-8000-000000000024',title:copy.standards,module:'engi_legal',updatedAt:'2026-12-11T12:00:00.000Z'}]:[chat], next_cursor: null } : { session: chat };
    else if (url.pathname.startsWith('/api/chats/') && url.pathname.endsWith('/messages')) payload = { items: messages, next_cursor: null };
    else if (url.pathname === '/api/documents') payload = { documents };
    else if (url.pathname === '/api/images') payload = { items: [], next_cursor: null };
    else if (url.pathname === '/api/me/projects' || url.pathname === '/api/projects') payload = { projects: [], next_cursor: null };
    else if (url.pathname === '/api/me/project-applications') payload = { applications: [] };
    else if (url.pathname === '/api/me/project-invitations') payload = { invitations: [] };
    else if (url.pathname === '/api/engimatch/projects') payload = { items: [], next_cursor: null, scoring_version: 'engi-match-v1' };
    else if (url.pathname === '/api/profiles') payload = { profiles: [], next_cursor: null };
    else if (url.pathname === '/api/direct-conversations') payload = { conversations: [], next_cursor: null };
    else if (url.pathname === '/api/direct-chat/eligible-contacts') payload = { contacts: [] };
    else { status = 501; payload = { error: { code: 'QA_UNSUPPORTED', message: 'Not implemented in isolated QA fixture' } }; }
    return new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
  };
  const { supabase } = await import('../../../lib/supabase');
  if (!supabase) throw new Error('Start QA Vite with synthetic localhost Supabase configuration');
  let session = role === 'guest' ? null : { access_token: 'qa-local-not-a-real-token', token_type: 'bearer', refresh_token: 'qa-local-only', expires_in: 86400, user: { id, app_metadata: {}, user_metadata: {}, aud: 'authenticated', created_at: stamp } } as Session;
  const listeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();
  supabase.auth.getSession = async () => ({ data: { session }, error: null });
  supabase.auth.onAuthStateChange = callback => {
    listeners.add(callback); queueMicrotask(() => { if (listeners.has(callback)) void callback('INITIAL_SESSION',session); });
    return { data: { subscription: { id: 'qa-local', callback, unsubscribe: () => { listeners.delete(callback); } } } };
  };
  supabase.auth.signOut = async () => { session = null; for (const callback of listeners) void callback('SIGNED_OUT', null); return { error: null }; };
  if (review.debug) {
  const badge = document.createElement('aside'); badge.setAttribute('aria-label','Isolated QA fixture'); badge.textContent = 'QA · synthetic ' + role + ' · no server';
  Object.assign(badge.style,{ position:'fixed', right:'8px', bottom:'90px', zIndex:'39', pointerEvents:'none', background:'#202C3D', color:'#FFFFFF', padding:'4px 8px', font:'12px Arial', borderRadius:'4px' }); document.body.append(badge);
  // Only synthetic request metadata, never credentials or account data.
  Object.defineProperty(window, '__v11QaCalls', { value: calls, configurable: true });
  }
}
