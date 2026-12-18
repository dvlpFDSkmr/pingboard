import type { NextApiRequest, NextApiResponse } from "next";
import { withLogger } from "@/lib/middleware/logger";
import { withErrorHandler } from "@/lib/middleware/errorHandler";
import { withMethods } from "@/lib/middleware/methods";
async function handler(_req: NextApiRequest, res: NextApiResponse) {
  return res.status(200).json({ ok: true, message: "PingBoard API is healthy" });
}
export default withLogger(withErrorHandler(withMethods(["GET"])(handler)));
