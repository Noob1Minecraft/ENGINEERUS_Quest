import React from 'react';
import { Flame, Info, LockKeyhole, UserRound } from 'lucide-react';
import type { LeaderboardController } from '../../../components/profileController';
import { Alert, Badge, Button, Card, EmptyState, PageHeader } from '../ui';
import { PROFILE_V12_COPY } from './profileCopy';

export type LeaderboardPageProps = { controller: LeaderboardController; authenticated: boolean; onRequireAuth: () => void };

/**
 * V12 Leaderboard. The ranking rows are the legacy hard-coded DEMONSTRATION rows: they are labelled as an
 * example everywhere (banner, caption, per-row tag) and never presented as live standings. The only real
 * data is the signed-in user's own XP, level and streak, which is shown separately and stays unranked.
 */
export function LeaderboardV12({ controller: c, authenticated, onRequireAuth }: LeaderboardPageProps) {
  const t = PROFILE_V12_COPY[c.lang];
  const u = c.user;
  return (
    <div className="v12-root v12-page v12-leaderboard">
      <PageHeader
        eyebrow={t.lbEyebrow}
        title={c.t.leaderboardDemoTitle}
        headingId="v12-leaderboard-title"
        meta={<Badge tone="warning" variant="outline">{t.demoBadge}</Badge>}
      />
      <Alert tone="warning" title={t.demoTitle} className="v12-leaderboard__notice">{c.t.leaderboardDemoNotice}</Alert>

      <div className="v12-leaderboard__grid">
        <section className="v12-leaderboard__mine" aria-labelledby="v12-lb-mine">
          <Card padding="lg">
            <div className="v12-leaderboard__mine-head">
              <h2 id="v12-lb-mine"><UserRound aria-hidden="true" />{t.yourAccount}</h2>
              {authenticated && <Badge tone="success" size="sm">{t.realData}</Badge>}
            </div>
            {authenticated ? (
              <>
                <p className="v12-leaderboard__name">{u.username}</p>
                <dl className="v12-leaderboard__stats">
                  <div><dt>{t.rank}</dt><dd>{c.t.leaderboardUnranked}</dd></div>
                  <div><dt>XP</dt><dd className="v12-numeric">{u.xp}</dd></div>
                  <div><dt>{t.level2}</dt><dd className="v12-numeric">{u.level}</dd></div>
                  <div><dt>{t.streak2}</dt><dd className="v12-numeric">{t.days(u.streak)}</dd></div>
                </dl>
              </>
            ) : (
              <EmptyState compact icon={<LockKeyhole />} title={t.lbGuest} actions={<Button variant="primary" size="sm" onClick={onRequireAuth}>{t.lbGuestAction}</Button>} />
            )}
          </Card>
          <p className="v12-leaderboard__hint"><Info aria-hidden="true" />{t.noFilters}</p>
        </section>

        <section className="v12-leaderboard__demo" aria-labelledby="v12-lb-demo">
          <div className="v12-leaderboard__demo-head">
            <h2 id="v12-lb-demo">{t.demoTitle}</h2>
            <Badge tone="warning" size="sm">{t.demoBadge}</Badge>
          </div>
          <table className="v12-leaderboard__table">
            <caption className="v12-visually-hidden">{t.demoCaption}</caption>
            <thead>
              <tr>
                <th scope="col">{t.rank}</th>
                <th scope="col">{t.engineer2}</th>
                <th scope="col" className="v12-leaderboard__num">XP</th>
                <th scope="col" className="v12-leaderboard__num">{t.level2}</th>
                <th scope="col" className="v12-leaderboard__num">{t.streak2}</th>
              </tr>
            </thead>
            <tbody>
              {c.demoEntries.map(entry => (
                <tr key={entry.rank}>
                  <td className="v12-leaderboard__rank v12-numeric" data-label={t.rank}>{entry.rank}</td>
                  <th scope="row" className="v12-leaderboard__who">
                    <span className="v12-leaderboard__who-name">{entry.name}</span>
                    <span className="v12-leaderboard__who-meta">{entry.university} · <span className="v12-leaderboard__tag">{t.demoRow}</span></span>
                  </th>
                  <td className="v12-leaderboard__num v12-numeric" data-label="XP">{entry.xp}</td>
                  <td className="v12-leaderboard__num v12-numeric" data-label={t.level2}>{entry.level}</td>
                  <td className="v12-leaderboard__num v12-numeric" data-label={t.streak2}><Flame aria-hidden="true" />{entry.streak}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
