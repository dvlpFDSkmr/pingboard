import type { MonitorView } from "@/types";
export function isDown(monitor: Pick<MonitorView, "active" | "status">) {
  return monitor.active && monitor.status === "DOWN";
}
export function colorOf(status: string) {
  if (status === "UP") return "#16a34a";
  if (status === "DOWN") return "#dc2626";
  return "#9ca3af";
}
