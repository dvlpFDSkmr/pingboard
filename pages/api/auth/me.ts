// The auth middleware has already verified the cookie and loaded the current database user.
import type { NextApiRequest, NextApiResponse } from "next";
import { currentUser, withAuth } from "@/lib/middleware/auth";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
async function handler(req: NextApiRequest, res: NextApiResponse) {
  return res.status(200).json({ user: currentUser(req) });
}
export default withLogger(withErrorHandler(withMethods(["GET"])(withAuth(handler))));
