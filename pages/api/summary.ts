import { prisma } from "@/lib/prisma";
import { toMonitorView } from "@/lib/shape";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const totalMonitors = await prisma.monitor.count();
  const activeMonitors = await prisma.monitor.findMany({
    where: { active: true },
    include: { checks: { orderBy: { id: "desc" }, take: 10 } },
  });

  const views = activeMonitors.map(toMonitorView); // get which ones are UP and which ones are down
  const upMonitors = views.filter((monitor) => monitor.status === "UP").length;
  const downMonitors = views.filter((monitor) => monitor.status === "DOWN").length;

  let sum = 0;
  let upCount = 0;
  for (const v of views) {
    if (v.status === "UP" && v.lastCheck) {
      sum = sum + v.lastCheck.responseMs;
      upCount = upCount + 1;
    }
  }
  
  const avgResponseMs = upCount === 0 ? null : Math.round(sum / upCount);
  return res.status(200).json({
    totalMonitors,
    upMonitors,
    downMonitors,
    paused: totalMonitors - views.length,
    avgResponseMs,
  });
}
