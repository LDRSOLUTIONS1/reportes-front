const rawAuthMode = (
  process.env.REACT_APP_AUTH_MODE || "collaborator"
).toLowerCase();

export const AUTH_MODE = rawAuthMode === "jwt" ? "jwt" : "collaborator";

export const IS_JWT_AUTH = AUTH_MODE === "jwt";

export const INTRANET_LOGIN_URL =
  process.env.REACT_APP_INTRANET_LOGIN_URL ||
  "https://ldrhsys.ldrhumanresources.com/";

export const SESSION_CHECK_INTERVAL_MS =
  Number(process.env.REACT_APP_SESSION_CHECK_INTERVAL_MS) || 120000;

export const SESSION_CHECK_MIN_GAP_MS = 15000;