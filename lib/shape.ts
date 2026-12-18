import type { Monitor, Check } from "@/generated/prisma/client";
import type { CheckInfo, MonitorView } from "../types/index";

// function converting DB monitor into a tidy shape
// returns a check info
export function toCheckInfo(check: Check): CheckInfo {
  return {
    id: check.id,
    ok: check.ok,
    statusCode: check.statusCode,
    responseMs: check.responseMs,
    error: check.error,
    createdAt: check.createdAt.toISOString(),
  };
}

// monitor and its list of checks
export function toMonitorView(monitor: Monitor & { checks: Check[] }): MonitorView {
  const last = monitor.checks[0] ?? null; // here bydef desc will be at top, as i have made data return that way
  const activeChecksCount = monitor.checks.filter((item) => item.ok).length;

  return {
    id: monitor.id,
    name: monitor.name,
    url: monitor.url,
    intervalMin: monitor.intervalMin,
    active: monitor.active,
    createdAt: monitor.createAt.toISOString(),

    status: !last ? "UNKNOWN" : last.ok ? "UP" : "DOWN",
    lastCheck: last ? toCheckInfo(last) : null,
    // Ok of every check, for making a heartbeat strip, extract all OK values, MAP HAI
    recent: monitor.checks.map((item) => item.ok).reverse(),
    // how many checks its OK out of all
    uptimePercent: monitor.checks.length === 0 ? null : Math.round((activeChecksCount / monitor.checks.length) * 100),

    // true if no last, else is last checked is due more than monitor's intervalMin
    due: !last || Date.now() - last.createdAt.getTime() > monitor.intervalMin * 60 * 100,
  };
}
