// Registration validates input, hashes the password, and returns only a safe public-user shape.
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { validateRegister } from "@/lib/validate";
import { hashPassword } from "@/lib/password";
import { toPublicUser } from "@/lib/shape";
import { AppError } from "@/lib/errors";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
import { withJsonBody } from "@/lib/middleware/jsonBody";
async function handler(req: NextApiRequest, res: NextApiResponse) {
  const errors = validateRegister(req.body);
  if (errors.length) throw new AppError(400, "Validation failed", errors);
  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const passwordHash = await hashPassword(req.body.password);
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const role = email === adminEmail ? "ADMIN" : "USER";
  try {
    const created = await prisma.user.create({ data: { name, email, passwordHash, role } });
    return res.status(201).json({ user: toPublicUser(created) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      throw new AppError(409, "That email is already registered");
    throw error;
  }
}
export default withLogger(withErrorHandler(withMethods(["POST"])(withJsonBody(handler))));
