import { prisma } from "@/lib/prisma";
import { toCheckInfo } from "@/lib/shape";
export async function getHistory(monitorId: number, limit: number) {
  const rows = await prisma.check.findMany({ where: { monitorId }, orderBy: { id: "desc" }, take: limit });
  const total = await prisma.check.count({ where: { monitorId } });
  const okCount = await prisma.check.count({ where: { monitorId, ok: true } });
  const avgResponseMs = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.responseMs, 0) / rows.length) : null;
  const uptimePercent = total ? Math.round(okCount / total * 100) : null;
  return { monitorId, total, uptimePercent, avgResponseMs, checks: rows.map(toCheckInfo) };
}
