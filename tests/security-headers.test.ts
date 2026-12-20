import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { createApp } from "../server/app";
import { loadServerEnv } from "../server/config/env";
import {
  CONTENT_SECURITY_POLICY_HEADER,
  PREVIEW_API_ORIGIN,
  PREVIEW_SUPABASE_ORIGIN,
  PREVIEW_CSP_VALUE,
  PRODUCTION_API_ORIGIN,
  PRODUCTION_SUPABASE_ORIGIN,
  PRODUCTION_CSP_VALUE,
  createContentSecurityPolicyDirectives,
  createFrontendContentSecurityPolicyDirectives,
} from "../server/security/contentSecurityPolicy";
import { withServer } from "./helpers";

function normalizeCsp(value: string): string {
  return value.split(";").map((directive) => directive.trim()).filter(Boolean).join(";");
}

const env = loadServerEnv({
  NODE_ENV: "production",
  SUPABASE_URL: PRODUCTION_SUPABASE_ORIGIN,
  SUPABASE_PUBLISHABLE_KEY: "test-publishable-placeholder",
  SUPABASE_SECRET_KEY: "test-secret-placeholder",
});

test("production CSP is restrictive and contains the required Engineerus origins", () => {
  const directives = createContentSecurityPolicyDirectives("production");

  assert.deepEqual(directives["default-src"], ["'self'"]);
  assert.deepEqual(directives["script-src"], ["'self'"]);
  assert.deepEqual(directives["frame-ancestors"], ["'none'"]);
  assert.deepEqual(directives["object-src"], ["'none'"]);
  assert.deepEqual(directives["base-uri"], ["'self'"]);
  assert.deepEqual(directives["form-action"], ["'self'"]);
  assert.ok(directives["connect-src"].includes(PRODUCTION_API_ORIGIN));
  assert.equal(directives["connect-src"].includes(PREVIEW_API_ORIGIN), false);
  assert.ok(directives["connect-src"].includes(PRODUCTION_SUPABASE_ORIGIN));
  assert.ok(directives["connect-src"].includes(PRODUCTION_SUPABASE_ORIGIN.replace("https://", "wss://")));
  assert.equal(PRODUCTION_CSP_VALUE.includes("groq"), false);
  assert.equal(PRODUCTION_CSP_VALUE.includes("unsafe-eval"), false);
  assert.equal(PRODUCTION_CSP_VALUE.includes("data:"), false);
  // blob: is allowed only for images (local upload previews), never for any other directive.
  for (const [directive, values] of Object.entries(directives)) {
    if (directive !== "img-src") assert.equal((values as readonly string[]).includes("blob:"), false, directive);
  }
  assert.equal((PRODUCTION_CSP_VALUE.match(/blob:/g) ?? []).length, 1);
  assert.equal(PRODUCTION_CSP_VALUE.includes("*"), false);
  assert.deepEqual(directives["style-src"], ["'self'", "'unsafe-inline'"]);
  assert.deepEqual(directives["img-src"], ["'self'", "https:", "blob:"]);
});

test("Preview CSP allows only the Preview API while production allows only the production API", () => {
  const preview = createFrontendContentSecurityPolicyDirectives("preview")["connect-src"];
  const production = createFrontendContentSecurityPolicyDirectives("production")["connect-src"];

  assert.ok(preview.includes(PREVIEW_API_ORIGIN));
  assert.equal(preview.includes(PRODUCTION_API_ORIGIN), false);
  assert.ok(preview.includes(PREVIEW_SUPABASE_ORIGIN));
  assert.equal(preview.includes(PRODUCTION_SUPABASE_ORIGIN), false);
  assert.ok(production.includes(PRODUCTION_API_ORIGIN));
  assert.equal(production.includes(PREVIEW_API_ORIGIN), false);
  assert.ok(production.includes(PRODUCTION_SUPABASE_ORIGIN));
  assert.equal(production.includes(PREVIEW_SUPABASE_ORIGIN), false);
  assert.equal(PREVIEW_CSP_VALUE.includes("*"), false);
  assert.equal(PRODUCTION_CSP_VALUE.includes("*"), false);
});

test("Render CSP derives exact Supabase HTTPS/WSS origins from configuration", async () => {
  const stagingEnv = { ...env, SUPABASE_URL: PREVIEW_SUPABASE_ORIGIN };
  await withServer(createApp(stagingEnv), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`);
    const csp = response.headers.get(CONTENT_SECURITY_POLICY_HEADER) ?? "";
    const connect = csp.split(";").find((part) => part.trim().startsWith("connect-src "))!
      .trim().split(/\s+/u).slice(1);
    assert.deepEqual(connect, [
      "'self'", PRODUCTION_API_ORIGIN, PREVIEW_SUPABASE_ORIGIN,
      PREVIEW_SUPABASE_ORIGIN.replace("https://", "wss://"),
    ]);
    assert.equal(connect.includes(PRODUCTION_SUPABASE_ORIGIN), false);
    assert.equal(connect.includes("https://unrelated.example"), false);
    assert.equal(connect.some((origin) => origin.includes("*")), false);
  });
  const configured = createContentSecurityPolicyDirectives("production", "https://another-project.supabase.co/");
  assert.ok(configured["connect-src"].includes("https://another-project.supabase.co"));
  assert.ok(configured["connect-src"].includes("wss://another-project.supabase.co"));
});

test("CSP configuration rejects insecure deployed URLs, credentials and wildcards", () => {
  for (const url of [
    "http://example.supabase.co", "https://user:password@example.supabase.co",
    "https://*.supabase.co", "not-a-url",
  ]) {
    assert.throws(() => createContentSecurityPolicyDirectives("production", url));
  }
});

test("development-only connection origins do not leak into the production policy", () => {
  const development = createContentSecurityPolicyDirectives("development")["connect-src"];
  const production = createContentSecurityPolicyDirectives("production")["connect-src"];

  assert.ok(development.includes("http://localhost:*"));
  assert.ok(development.includes("ws://localhost:*"));
  assert.equal(production.some((source) => source.includes("localhost")), false);
  assert.equal(production.some((source) => source.includes("127.0.0.1")), false);
});

test("Express emits an enforcing CSP without weakening Helmet headers", async () => {
  await withServer(createApp(env), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.equal(
      normalizeCsp(response.headers.get(CONTENT_SECURITY_POLICY_HEADER) ?? ""),
      normalizeCsp(PRODUCTION_CSP_VALUE),
    );
    assert.equal(response.headers.get("content-security-policy-report-only"), null);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-powered-by"), null);
  });
});

test("Vercel deploys host-scoped enforcing CSP values and browser-only output directory", () => {
  const config = JSON.parse(readFileSync(path.resolve("vercel.json"), "utf8")) as {
    outputDirectory: string;
    headers: Array<{
      has?: Array<{ type: string; value: string | { re?: string } }>;
      headers: Array<{ key: string; value: string }>;
    }>;
  };
  const conditionMatchesHost = (value: string | { re?: string }, host: string) => typeof value === "string"
    ? value === host
    : typeof value.re === "string" && new RegExp(value.re, "u").test(host);
  const cspForHost = (host: string) => config.headers
    .find((entry) => entry.has?.some((condition) => condition.type === "host" && conditionMatchesHost(condition.value, host)))
    ?.headers.find((header) => header.key === CONTENT_SECURITY_POLICY_HEADER)?.value;

  assert.equal(config.outputDirectory, "dist");
  assert.equal(cspForHost("equest.kz"), PRODUCTION_CSP_VALUE);
  assert.equal(
    cspForHost("engineerus-quest-git-any-authenticated-preview-enginnerus.vercel.app"),
    PREVIEW_CSP_VALUE,
  );
  assert.equal(cspForHost("unrelated-project.vercel.app"), undefined);
  assert.equal(cspForHost("equest.kz")?.includes(PREVIEW_API_ORIGIN), false);
  assert.equal(cspForHost("equest.kz")?.includes("*"), false);
});

test("Vercel emits the two requested headers once without conflicting values", () => {
  const config = JSON.parse(readFileSync(path.resolve("vercel.json"), "utf8")) as {
    headers: Array<{ headers: Array<{ key: string; value: string }> }>;
  };
  const allHeaders = config.headers.flatMap((entry) => entry.headers);
  const valuesFor = (key: string) => allHeaders
    .filter((header) => header.key.toLowerCase() === key.toLowerCase())
    .map((header) => header.value);

  assert.deepEqual(valuesFor("X-Content-Type-Options"), ["nosniff"]);
  assert.deepEqual(valuesFor("Referrer-Policy"), ["no-referrer"]);
  assert.equal(valuesFor("Content-Security-Policy-Report-Only").length, 0);
  assert.equal(valuesFor(CONTENT_SECURITY_POLICY_HEADER).length > 0, true);
});
