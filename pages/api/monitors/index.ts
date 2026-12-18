import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { toMonitorView } from "@/lib/shape";
import { parseLimit, validateMonitor } from "@/lib/validate";
import { sendError } from "@/lib/sendError";
import type { NextApiRequest, NextApiResponse } from "next";

// for all monitors
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    console.log("[monitors] 1/6 receive");

    // ?active= may only be "true", "false" or missing
    const activeQuery = req.query.active;
    if (activeQuery !== undefined && activeQuery !== "true" && activeQuery !== "false") {
      return sendError(res, 400, "active must be true or false");
    }

    const where: { active?: boolean } = {};
    if (activeQuery === "true") where.active = true;
    if (activeQuery === "false") where.active = false;

    const limit = parseLimit(req.query.limit, 50);
    if (limit === null) {
      return sendError(res, 400, "limit must be a whole number from 1 to 50");
    }

    console.log("[monitors] 4/6 db query");
    // fetch each monitor with their latest checks
    const allMonitors = await prisma.monitor.findMany({
      where,
      take: limit,
      orderBy: { id: "asc" },
      include: {
        checks: { orderBy: { id: "desc" }, take: 10 },
      },
    });

    console.log("[monitors] 5/6 shape");
    const views = allMonitors.map(toMonitorView);

    console.log(`[monitors] 6/6 send ${views.length} monitors`);
    return res.status(200).json(views);
  }

  if (req.method === "POST") {
    // confirm the incoming content is JSON
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.includes("application/json")) {
      return sendError(res, 412, "Content-Type must be application/json");
    }
    // caller name
    console.log(`${req.method} ${req.url} from ${req.headers["user-agent"]}`);

    const errors = validateMonitor(req.body, "create");
    if (errors.length > 0) {
      return sendError(res, 400, "Validation failed", errors);
    }

    const { name, url, intervalMin } = req.body;

    try {
      const monitor = await prisma.monitor.create({
        data: {
          name: name.trim(),
          url: url.trim(),
          intervalMin: intervalMin ?? 5,
        },
      });

      return res.status(201).json({ monitor });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return sendError(res, 409, "That website is already being monitored");
      }
      console.error(error);
      return sendError(res, 500, "Something went wrong");
    }
  }

  return sendError(res, 405, "Method not allowed");
}