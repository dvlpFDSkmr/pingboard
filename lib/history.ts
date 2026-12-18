import { prisma } from "./prisma";
import { toCheckInfo } from "./shape";

export async function getHistory(monitorId: number, limit: number) {
  // apne newest checks upto a limit
  const rows = await prisma.check.findMany({ where: { monitorId }, orderBy: { id: "desc" }, take: limit });
  const total = await prisma.check.count({ where: { monitorId } }); // checks in total
  const okCount = await prisma.check.count({ where: { monitorId, ok: true } });

  let sum = 0;
  for (const c of rows) {
    sum += c.responseMs;
  }
  const avgResponseMs = rows.length === 0 ? null : Math.round(sum / rows.length);
  const uptimePercent = total === 0 ? null : Math.round((okCount / total) * 100);

  return { monitorId, total, uptimePercent, avgResponseMs, checks: rows.map(toCheckInfo) };
}
