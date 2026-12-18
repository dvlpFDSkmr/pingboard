// Logout invalidates the browser session by expiring the HttpOnly token cookie.
import { clearAuthCookie } from "@/lib/cookies";
import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
async function handler(_req: NextApiRequest, res: NextApiResponse) {
  clearAuthCookie(res);
  return res.status(200).json({ ok: true });
}
export default withLogger(withErrorHandler(withMethods(["POST"])(handler)));
