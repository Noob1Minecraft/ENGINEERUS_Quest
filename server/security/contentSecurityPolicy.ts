export const CONTENT_SECURITY_POLICY_HEADER = "Content-Security-Policy";
export const PRODUCTION_API_ORIGIN = "https://api.equest.kz";
export const PREVIEW_API_ORIGIN = "https://engineerus-quest-supabase.onrender.com";
export const PRODUCTION_SUPABASE_ORIGIN = "https://gsudtcyoaknehfixaxha.supabase.co";
export const PREVIEW_SUPABASE_ORIGIN = "https://avalndchkvkoqxsnrvxm.supabase.co";

const createDirectiveEntries = (apiOrigin: string, supabaseOrigin: string) => [
  ["default-src", ["'self'"]],
  ["script-src", ["'self'"]],
  // React currently renders two progress indicators with style attributes.
  // Keep this exception limited to styles; scripts do not allow unsafe-inline.
  ["style-src", ["'self'", "'unsafe-inline'"]],
  // Profile v2 accepts HTTPS avatar URLs. data: remains disallowed. blob: is allowed for images only,
  // so <img> can preview files the user is about to upload (URL.createObjectURL, same-origin only);
  // scripts, connections, frames and the default source never accept blob:.
  ["img-src", ["'self'", "https:", "blob:"]],
  ["font-src", ["'self'"]],
  ["connect-src", [
    "'self'",
    apiOrigin,
    supabaseOrigin,
    supabaseOrigin.replace("https://", "wss://"),
  ]],
  ["frame-ancestors", ["'none'"]],
  ["object-src", ["'none'"]],
  ["base-uri", ["'self'"]],
  ["form-action", ["'self'"]],
] as const;

const serializeDirectives = (entries: ReturnType<typeof createDirectiveEntries>) => entries
  .map(([directive, values]) => `${directive} ${values.join(" ")}`)
  .join("; ");

export const PRODUCTION_CSP_VALUE = serializeDirectives(
  createDirectiveEntries(PRODUCTION_API_ORIGIN, PRODUCTION_SUPABASE_ORIGIN),
);

export const PREVIEW_CSP_VALUE = serializeDirectives(
  createDirectiveEntries(PREVIEW_API_ORIGIN, PREVIEW_SUPABASE_ORIGIN),
);

export function createFrontendContentSecurityPolicyDirectives(
  environment: "production" | "preview",
): Record<string, string[]> {
  const apiOrigin = environment === "production" ? PRODUCTION_API_ORIGIN : PREVIEW_API_ORIGIN;
  const supabaseOrigin = environment === "production" ? PRODUCTION_SUPABASE_ORIGIN : PREVIEW_SUPABASE_ORIGIN;
  return Object.fromEntries(
    createDirectiveEntries(apiOrigin, supabaseOrigin).map(([directive, values]) => [directive, [...values]]),
  ) as Record<string, string[]>;
}

export function createContentSecurityPolicyDirectives(
  nodeEnv: string,
  supabaseUrl = PRODUCTION_SUPABASE_ORIGIN,
): Record<string, string[]> {
  const directives = createFrontendContentSecurityPolicyDirectives("production");
  const configuredUrl = new URL(supabaseUrl);
  const localHttp = nodeEnv !== "production"
    && configuredUrl.protocol === "http:"
    && ["localhost", "127.0.0.1", "[::1]"].includes(configuredUrl.hostname);
  if ((configuredUrl.protocol !== "https:" && !localHttp)
    || configuredUrl.username || configuredUrl.password || configuredUrl.hostname.includes("*")) {
    throw new Error("Invalid Supabase origin for Content-Security-Policy");
  }
  // Use the configured project only, never a wildcard or request-supplied origin.
  directives["connect-src"] = [
    "'self'",
    PRODUCTION_API_ORIGIN,
    configuredUrl.origin,
    configuredUrl.origin.replace(/^http/u, "ws"),
  ];

  if (nodeEnv !== "production") {
    directives["connect-src"].push(
      "http://localhost:*",
      "http://127.0.0.1:*",
      "ws://localhost:*",
      "ws://127.0.0.1:*",
    );
  }

  return directives;
}
