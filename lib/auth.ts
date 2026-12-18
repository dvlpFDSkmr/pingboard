import type { NextApiRequest } from "next";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/token";
import { toPublicUser } from "@/lib/shape";
import type { PublicUser } from "@/types";

export async function getUserFromRequest(req: NextApiRequest): Promise<PublicUser | null> {
  const token = req.cookies.token;
  if (!token) return null;
  const userId = verifyToken(token);
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) return null;
  return toPublicUser(user);
}
