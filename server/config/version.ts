// Non-sensitive deployment identity for /api/health. Only a validated Git commit id (hex) is ever
// returned: never raw environment values, service ids, hostnames or credentials.
//
// Sources, in order: RENDER_GIT_COMMIT (set by Render for Git-backed deploys), then GIT_COMMIT_SHA
// (for other hosts or manual deploys). Anything that is not a 7-40 character hex string is ignored.

const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/u;
export const SHORT_COMMIT_LENGTH = 12;

export type BuildVersion = { commit: string; source: "render" | "env" | "unknown" };

export function normalizeCommit(value: string | undefined): string | null {
  const text = (value ?? "").trim().toLowerCase();
  return COMMIT_PATTERN.test(text) ? text.slice(0, SHORT_COMMIT_LENGTH) : null;
}

export function resolveBuildVersion(env: NodeJS.ProcessEnv = process.env): BuildVersion {
  const render = normalizeCommit(env.RENDER_GIT_COMMIT);
  if (render) return { commit: render, source: "render" };
  const generic = normalizeCommit(env.GIT_COMMIT_SHA);
  if (generic) return { commit: generic, source: "env" };
  return { commit: "unknown", source: "unknown" };
}
