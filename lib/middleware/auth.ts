// Authentication verifies the signed cookie and reloads the user so disabled/deleted accounts lose access.
import type { NextApiRequest } from "next";
import { AppError } from "@/lib/errors";
import { getUserFromRequest } from "@/lib/auth";
import type { AuthedRequest, Middleware } from "./types";
export const withAuth: Middleware = (handler) => async (req, res) => {
  const user = await getUserFromRequest(req);
  if (!user) throw new AppError(401, "Please log in");
  (req as AuthedRequest).user = user;
  return handler(req, res);
};
export function currentUser(req: NextApiRequest) {
  return (req as AuthedRequest).user;
}
