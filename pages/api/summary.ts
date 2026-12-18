import { prisma } from "@/lib/prisma";
import { toMonitorView } from "@/lib/shape";
import { currentUser, withAuth } from "@/lib/middleware/auth";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = currentUser(req);
  const total = await prisma.monitor.count({ where: { userId: user.id } });
  const rows = await prisma.monitor.findMany({
    where: { userId: user.id, active: true },
    include: { checks: { orderBy: { id: "desc" }, take: 10 } },
  });
  const views = rows.map(toMonitorView);
  const up = views.filter((m) => m.status === "UP").length;
  const down = views.filter((m) => m.status === "DOWN").length;
  const responseTimes = views.filter((m) => m.lastCheck?.ok).map((m) => m.lastCheck!.responseMs);
  const avgResponseMs = responseTimes.length ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length) : null;
  return res.status(200).json({ total, up, down, paused: total - rows.length, avgResponseMs });
}
export default withLogger(withErrorHandler(withMethods(["GET"])(withAuth(handler))));
