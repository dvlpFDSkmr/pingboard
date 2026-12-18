// A failed website check is a valid monitoring result, not an API/server failure.
import { pingUrl } from "@/lib/checker";
import { prisma } from "@/lib/prisma";
import { toCheckInfo } from "@/lib/shape";
import { AppError } from "@/lib/errors";
import { checkUrlSafety } from "@/lib/urlGuard";
import { currentMonitor, withOwnedMonitor } from "@/lib/middleware/ownedMonitor";
import { withAuth } from "@/lib/middleware/auth";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
async function handler(req: NextApiRequest, res: NextApiResponse) {
  const monitor = currentMonitor(req);
  const safety = await checkUrlSafety(monitor.url);
  if (!safety.safe) throw new AppError(400, safety.reason);
  const outcome = await pingUrl(monitor.url);
  const saved = await prisma.check.create({ data: { monitorId: monitor.id, ...outcome } });
  return res.status(201).json(toCheckInfo(saved));
}
export default withLogger(withErrorHandler(
  withMethods(["POST"])(withAuth(withOwnedMonitor(handler)))
));
