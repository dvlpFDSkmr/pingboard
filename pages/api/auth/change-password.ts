import type { NextApiRequest, NextApiResponse } from "next";

import { AppError } from "@/lib/errors";
import { currentUser, withAuth } from "@/lib/middleware/auth";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withJsonBody } from "@/lib/middleware/jsonBody";
import { withLogger } from "@/lib/middleware/logger";
import { withMethods } from "@/lib/middleware/methods";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { validateChangePassword } from "@/lib/validate";

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const errors = validateChangePassword(req.body);
  if (errors.length) {
    throw new AppError(400, "Validation failed", errors);
  }

  const user = currentUser(req);
  const row = await prisma.user.findUnique({ where: { id: user.id } });

  const passwordMatches =
    row && (await verifyPassword(req.body.currentPassword, row.passwordHash));

  if (!passwordMatches) {
    throw new AppError(401, "Current password is incorrect");
  }

  const passwordHash = await hashPassword(req.body.newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  return res.status(200).json({ ok: true });
}

export default withLogger(
  withErrorHandler(
    withMethods(["POST"])(withJsonBody(withAuth(handler)))
  )
);