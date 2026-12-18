// Admin-only endpoint: the role middleware runs after authentication and before this handler.
import { prisma } from "@/lib/prisma";
import { toPublicUser } from "@/lib/shape";
import { currentUser, withAuth } from "@/lib/middleware/auth";
import { withRole } from "@/lib/middleware/role";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
async function handler(req: NextApiRequest, res: NextApiResponse) {
  currentUser(req);
  const rows = await prisma.user.findMany({
    orderBy: { id: "asc" }, include: { _count: { select: { monitors: true } } },
  });
  return res.status(200).json(rows.map((row) => ({
    ...toPublicUser(row), monitorCount: row._count.monitors,
  })));
}
export default withLogger(withErrorHandler(
  withMethods(["GET"])(withAuth(withRole("ADMIN")(handler)))
));
