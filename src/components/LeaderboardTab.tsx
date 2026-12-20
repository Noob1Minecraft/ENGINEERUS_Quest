import React from 'react';
import { UserProfile, Language } from '../types';
import { TRANSLATIONS } from '../data';
import { Trophy, Flame, Info } from 'lucide-react';
import type { LeaderboardController } from './profileController';

interface LeaderboardTabProps {
  user: UserProfile;
  lang: Language;
  /** V12 presentation (behind the UI flag). Receives the same demo rows and the user's real counters. */
  renderV12?: (controller: LeaderboardController) => React.ReactNode;
}

/**
 * Where a leaderboard row comes from. Only 'demo' exists today: there is no server-calculated ranking.
 * A future verified ranking must add its own source and its own presentation; demo rows must never be
 * rendered as real standings (no national position, no champion title, no rank for the visitor).
 */
export type LeaderboardRowSource = 'demo';

export type LeaderboardRow = {
  source: LeaderboardRowSource;
  rank: number;
  name: string;
  xp: number;
  level: number;
  streak: number;
  university: string;
};

/** Row shape shared with the V12 leaderboard; always demonstration data. */
export type LeaderboardEntry = LeaderboardRow;
export type LeaderboardText = typeof TRANSLATIONS['ru'];

/** Fixed illustrative rows (not real students or real scores). */
export const LEADERBOARD_DEMO_ROWS: readonly LeaderboardRow[] = [
  { source: 'demo', rank: 1, name: 'Арман Сериков (Satbayev Univ)', xp: 1450, level: 15, streak: 18, university: 'Satbayev' },
  { source: 'demo', rank: 2, name: 'Алина Киимбаева (AUES)', xp: 1220, level: 13, streak: 14, university: 'AUES' },
  { source: 'demo', rank: 3, name: 'Данияр Касымов (Nazarbayev Univ)', xp: 980, level: 10, streak: 9, university: 'NU' },
  { source: 'demo', rank: 4, name: 'Темирлан Беков (KazNU)', xp: 750, level: 8, streak: 7, university: 'KazNU' },
  { source: 'demo', rank: 5, name: 'Аружан Муратова (ENU)', xp: 620, level: 7, streak: 5, university: 'ENU' },
  { source: 'demo', rank: 6, name: 'Санжар Ибраев (KBTU)', xp: 510, level: 6, streak: 4, university: 'KBTU' },
];

export const LeaderboardTab: React.FC<LeaderboardTabProps> = ({ user, lang, renderV12 }) => {
  const t = TRANSLATIONS[lang];
  if (renderV12) return <>{renderV12({ lang, t, user, demoEntries: LEADERBOARD_DEMO_ROWS })}</>;
  const guest = user.id === 'guest';

  return (
    <section className="eq-legacy-page eq-leaderboard eq-ranking-register" aria-labelledby="leaderboard-title" data-ranking-source="demo">
      <header className="eq-legacy-page__header eq-leaderboard__header">
          <div>
            <span className="eq-legacy-page__eyebrow"><Trophy aria-hidden="true" />{t.leaderboardDemoEyebrow}</span>
            <h2 id="leaderboard-title" className="eq-legacy-page__title">
              {t.leaderboardDemoTitle}
            </h2>
            <p className="eq-legacy-page__description eq-leaderboard__demo-notice" role="note">
              <Info aria-hidden="true" />{t.leaderboardDemoNotice}
            </p>
          </div>

          <div className="eq-leaderboard__position">
            <span>{t.leaderboardPersonalStats}</span>
            <strong className="is-unranked">{t.leaderboardUnranked}</strong>
            <small>{guest ? t.leaderboardGuestStats : `${user.xp} XP · Lvl ${user.level}`}</small>
          </div>
      </header>

      <div className="eq-leaderboard__columns" aria-hidden="true">
        <span>{lang === 'kk' ? 'ОРЫН' : lang === 'en' ? 'RANK' : 'МЕСТО'}</span>
        <span>{lang === 'kk' ? 'ИНЖЕНЕР' : lang === 'en' ? 'ENGINEER' : 'ИНЖЕНЕР'}</span>
        <span>XP</span>
        <span>{lang === 'kk' ? 'ДЕҢГЕЙ' : lang === 'en' ? 'LEVEL' : 'УРОВЕНЬ'}</span>
        <span>{lang === 'kk' ? 'СЕРИЯ' : lang === 'en' ? 'STREAK' : 'СЕРИЯ'}</span>
      </div>
      <div className="eq-leaderboard__list" role="list" aria-label={t.leaderboardDemoTitle}>
          {LEADERBOARD_DEMO_ROWS.map((entry) => (
              <div
                key={entry.rank}
                role="listitem"
                className="eq-leaderboard-row is-demo"
                data-row-source={entry.source}
              >
                <span className="eq-leaderboard-row__rank">{String(entry.rank).padStart(2, '0')}</span>

                <div className="eq-leaderboard-row__identity">
                  <div><strong>{entry.name}</strong><span className="eq-leaderboard-row__demo-badge">{t.leaderboardDemoBadge}</span></div>
                  <p>{entry.university}</p>
                </div>
                <div className="eq-leaderboard-row__score">
                  <strong>{entry.xp}</strong><span>XP</span>
                </div>
                <span className="eq-leaderboard-row__level"><small>{t.levelLabel}</small>{entry.level}</span>
                <span className="eq-leaderboard-row__streak"><Flame aria-hidden="true" />{entry.streak}<small>{t.streakLabel}</small></span>
              </div>
          ))}

          <div role="listitem" className="eq-leaderboard-row is-current">
            <span className="eq-leaderboard-row__rank" aria-label={t.leaderboardUnranked}>—</span>
            <div className="eq-leaderboard-row__identity">
              <div><strong>{user.username} ({t.you})</strong><span>{t.yourAccount}</span></div>
              <p>{t.leaderboardUnranked}</p>
            </div>
            <div className="eq-leaderboard-row__score"><strong>{user.xp}</strong><span>XP</span></div>
            <span className="eq-leaderboard-row__level"><small>{t.levelLabel}</small>{user.level}</span>
            <span className="eq-leaderboard-row__streak"><Flame aria-hidden="true" />{user.streak}<small>{t.streakLabel}</small></span>
          </div>
      </div>
    </section>
  );
};
