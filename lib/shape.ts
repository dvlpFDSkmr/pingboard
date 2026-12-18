import type { Check, Monitor, User } from "@/generated/prisma/client";
import type { CheckInfo, MonitorView, PublicUser } from "@/types";

export function toCheckInfo(check: Check): CheckInfo {
  return {
    id: check.id, ok: check.ok, statusCode: check.statusCode, responseMs: check.responseMs,
    error: check.error, createdAt: check.createdAt.toISOString(),
  };
}
// Convert Prisma rows into the smaller, UI-friendly shape returned by monitor APIs.
export function toMonitorView(monitor: Monitor & { checks: Check[] }): MonitorView {
  const last = monitor.checks[0] ?? null;
  const successes = monitor.checks.filter((check) => check.ok).length;
  return {
    id: monitor.id, name: monitor.name, url: monitor.url, intervalMin: monitor.intervalMin,
    active: monitor.active, createdAt: monitor.createdAt.toISOString(),
    status: !last ? "UNKNOWN" : last.ok ? "UP" : "DOWN",
    lastCheck: last ? toCheckInfo(last) : null,
    recent: [...monitor.checks].reverse().map((check) => check.ok),
    uptimePercent: monitor.checks.length ? Math.round(successes / monitor.checks.length * 100) : null,
    due: !last || Date.now() - last.createdAt.getTime() > monitor.intervalMin * 60 * 1000,
  };
}
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id, name: user.name, email: user.email, role: user.role,
    active: user.active, createdAt: user.createdAt.toISOString(),
  };
}
