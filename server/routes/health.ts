import { Router } from "express";
import { resolveBuildVersion, type BuildVersion } from "../config/version";

const SERVICE_NAME = "engineerus-api";

function healthPayload(version: BuildVersion) {
  return {
    status: "ok",
    service: SERVICE_NAME,
    version,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  };
}

export function createHealthRouter(version: BuildVersion = resolveBuildVersion()): Router {
  const router = Router();

  router.get("/health", (_request, response) => {
    response.status(200).json(healthPayload(version));
  });

  router.get("/api/health", (_request, response) => {
    response.status(200).json(healthPayload(version));
  });

  return router;
}
