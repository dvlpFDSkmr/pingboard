// Login compares the submitted password with the stored bcrypt hash before issuing a session cookie.
import { prisma } from "@/lib/prisma";
import { validateLogin } from "@/lib/validate";
import { verifyPassword } from "@/lib/password";
import { signToken } from "@/lib/token";
import { setAuthCookie } from "@/lib/cookies";
import { toPublicUser } from "@/lib/shape";
import { AppError } from "@/lib/errors";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
import { withJsonBody } from "@/lib/middleware/jsonBody";

async function handler(req: NextApiRequest, res: NextApiResponse) {
  const errors = validateLogin(req.body);
  if (errors.length) {
    throw new AppError(400, "Validation failed", errors);
  }

  const email = req.body.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  if (
    !user ||
    !user.active ||
    !(await verifyPassword(req.body.password, user.passwordHash))
  ) {
    if (user && !user.active) {
      throw new AppError(403, "This account has been disabled");
    }
    throw new AppError(401, "Invalid email or password");
  }

  setAuthCookie(res, signToken(user.id));
  return res.status(200).json({ user: toPublicUser(user) });
}

export default withLogger(
  withErrorHandler(withMethods(["POST"])(withJsonBody(handler)))
);