// The ownership middleware resolves this id before the handler, so every operation is scoped to the current user.
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { parseId, validateMonitor } from "@/lib/validate";
import { toMonitorView } from "@/lib/shape";
import { AppError } from "@/lib/errors";
import { currentUser, withAuth } from "@/lib/middleware/auth";
import { currentMonitor, withOwnedMonitor } from "@/lib/middleware/ownedMonitor";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
import { withJsonBody } from "@/lib/middleware/jsonBody";

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const monitor = currentMonitor(req);
  if (req.method === "GET") return res.status(200).json({ monitor: toMonitorView(monitor) });
  if (req.method === "DELETE") {
    await prisma.monitor.delete({ where: { id: monitor.id } });
    return res.status(204).end();
  }
  const mode = req.method === "PUT" ? "replace" : "update";
  const errors = validateMonitor(req.body, mode);
  if (errors.length) throw new AppError(400, "Validation failed", errors);
  const data: Prisma.MonitorUpdateInput = {};
  if (req.body.name !== undefined) data.name = req.body.name.trim();
  if (req.body.url !== undefined) data.url = req.body.url.trim();
  if (req.body.intervalMin !== undefined) data.intervalMin = req.body.intervalMin;
  if (req.body.active !== undefined) data.active = req.body.active;
  try {
    const updated = await prisma.monitor.update({
      where: { id: monitor.id }, data,
      include: { checks: { orderBy: { id: "desc" }, take: 10 } },
    });
    return res.status(200).json(toMonitorView(updated));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      throw new AppError(409, "That website is already being monitored");
    throw error;
  }
}
export default withLogger(withErrorHandler(
  withMethods(["GET", "PUT", "PATCH", "DELETE"])(
    withJsonBody(withAuth(withOwnedMonitor(handler)))
  )
));
