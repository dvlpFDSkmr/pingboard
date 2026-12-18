import { prisma } from "@/lib/prisma";
import { parseId, validateUserUpdate } from "@/lib/validate";
import { toPublicUser } from "@/lib/shape";
import { AppError } from "@/lib/errors";
import { currentUser, withAuth } from "@/lib/middleware/auth";
import { withRole } from "@/lib/middleware/role";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
import { withJsonBody } from "@/lib/middleware/jsonBody";
async function handler(req: NextApiRequest, res: NextApiResponse) {
  const id = parseId(req.query.id);
  if (id === null) throw new AppError(400, "id must be a positive whole number");
  const me = currentUser(req);
  if (id === me.id) throw new AppError(400, "You cannot change your own account");
  const errors = validateUserUpdate(req.body);
  if (errors.length) throw new AppError(400, "Validation failed", errors);
  const data: { role?: "USER" | "ADMIN"; active?: boolean } = {};
  if (req.body.role !== undefined) data.role = req.body.role;
  if (req.body.active !== undefined) data.active = req.body.active;
  const updated = await prisma.user.update({ where: { id }, data });
  return res.status(200).json({ user: toPublicUser(updated) });
}
export default withLogger(withErrorHandler(
  withMethods(["PATCH"])(withJsonBody(withAuth(withRole("ADMIN")(handler))))
));
