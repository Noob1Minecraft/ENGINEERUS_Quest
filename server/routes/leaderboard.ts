import { Router } from "express";

const LEADERBOARD_SEED = [
  { rank: 1, name: "Арман Сериков (Satbayev Univ)", xp: 1450, level: 15, streak: 18 },
  { rank: 2, name: "Алина Киимбаева (AUES)", xp: 1220, level: 13, streak: 14 },
  { rank: 3, name: "Данияр Касымов (NU)", xp: 980, level: 10, streak: 9 },
  { rank: 4, name: "Темирлан Беков (KazNU)", xp: 750, level: 8, streak: 7 },
  { rank: 5, name: "Аружан Муратова (ENU)", xp: 620, level: 7, streak: 5 },
];

// Static demonstration only. Preserve the legacy rows/total for existing clients.
export function createLeaderboardRouter(): Router {
  const router = Router();
  router.get("/api/leaderboard", (_req, res) => res.json({
    leaderboard: LEADERBOARD_SEED,
    total: LEADERBOARD_SEED.length,
    demo: true,
  }));
  return router;
}
