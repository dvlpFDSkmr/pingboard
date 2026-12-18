export type FieldError = { field: string; message: string };
export type CheckInfo = {
  id: number; ok: boolean; statusCode: number | null; responseMs: number;
  error: string | null; createdAt: string;
};
export type MonitorView = {
  id: number; name: string; url: string; intervalMin: number; active: boolean;
  createdAt: string; status: "UP" | "DOWN" | "UNKNOWN"; lastCheck: CheckInfo | null;
  recent: boolean[]; uptimePercent: number | null; due: boolean;
};
export type PublicUser = {
  id: number; name: string; email: string; role: "USER" | "ADMIN";
  active: boolean; createdAt: string;
};
export type AdminUser = PublicUser & { monitorCount: number };
export type Summary = {
  total: number; up: number; down: number; paused: number; avgResponseMs: number | null;
};
export type MonitorRow = {
  id: number; name: string; url: string; intervalMin: number; active: boolean;
};
export type History = {
  monitorId: number; total: number; uptimePercent: number | null;
  avgResponseMs: number | null; checks: CheckInfo[];
};
