// Resolves a monitor only when it belongs to the authenticated user; distinguishes missing from forbidden ids.
import type { NextApiRequest } from "next";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/validate";
import { AppError } from "@/lib/errors";
import { currentUser } from "./auth";
import type { Middleware, MonitorRequest } from "./types";
export const withOwnedMonitor: Middleware = (handler) => async (req, res) => {
  const id = parseId(req.query.id);
  if (id === null) throw new AppError(400, "id must be a positive whole number");
  const user = currentUser(req);
  const monitor = await prisma.monitor.findUnique({
    where: { id }, include: { checks: { orderBy: { id: "desc" }, take: 10 } },
  });
  if (!monitor) throw new AppError(404, "Monitor not found");
  if (monitor.userId !== user.id) throw new AppError(403, "You do not own this monitor");
  (req as MonitorRequest).monitor = monitor;
  return handler(req, res);
};
export function currentMonitor(req: NextApiRequest) {
  return (req as MonitorRequest).monitor;
}
