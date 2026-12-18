// GET lists only the signed-in user’s monitors; POST validates and creates one owned by that user.
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { toMonitorView } from "@/lib/shape";
import { parseLimit, validateMonitor } from "@/lib/validate";
import { AppError } from "@/lib/errors";
import { checkUrlSafety } from "@/lib/urlGuard";
import { currentUser, withAuth } from "@/lib/middleware/auth";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
import { withJsonBody } from "@/lib/middleware/jsonBody";

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = currentUser(req);
  if (req.method === "GET") {
    const active = req.query.active;
    if (active !== undefined && active !== "true" && active !== "false")
      throw new AppError(400, "active must be true or false");
    const limit = parseLimit(req.query.limit, 50);
    if (limit === null) throw new AppError(400, "limit must be a whole number from 1 to 50");
    const where: { userId: number; active?: boolean } = { userId: user.id };
    if (active === "true") where.active = true;
    if (active === "false") where.active = false;
    const rows = await prisma.monitor.findMany({
      where, take: limit, orderBy: { id: "asc" },
      include: { checks: { orderBy: { id: "desc" }, take: 10 } },
    });
    return res.status(200).json(rows.map(toMonitorView));
  }
  const errors = validateMonitor(req.body, "create");
  if (errors.length) throw new AppError(400, "Validation failed", errors);
  const name = req.body.name.trim();
  const url = req.body.url.trim();
  const safety = await checkUrlSafety(url);
  if (!safety.safe) throw new AppError(400, safety.reason);
  try {
    const monitor = await prisma.monitor.create({
      data: { name, url, intervalMin: req.body.intervalMin ?? 5, userId: user.id },
      include: { checks: { orderBy: { id: "desc" }, take: 10 } },
    });
    return res.status(201).json(toMonitorView(monitor));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      throw new AppError(409, "That website is already being monitored");
    throw error;
  }
}
export default withLogger(withErrorHandler(withMethods(["GET", "POST"])(withJsonBody(withAuth(handler)))));
