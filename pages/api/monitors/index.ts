import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { toMonitorView } from "@/lib/shape";
import type { NextApiRequest, NextApiResponse } from "next";

// for all monitors
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    console.log("[monitors] 1/6 receive");
    const where: { active?: boolean } = {};
    if (req.query.active === "true") where.active = true;
    if (req.query.active === "false") where.active = false;

    const limit = Number(req.query.limit) || undefined;

    console.log("[monitors] 4/6 db query");
    // ftech each monitor with their latest checks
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
    // confirm kro ki aane wala content JSON hi hai
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.includes("application/json")) {
      return res.status(412).json({ error: "Content-Type must be application/json" });
    }
    // caller name
    console.log(`${req.method} ${req.url} from ${req.headers["user-agent"]}`);

    const { name, url, intervalMin } = req.body;

    if (!name || !url || name.trim() === "") {
      return res.status(400).json({ error: "name and url are required" });
    }

    if (typeof name !== "string") {
      return res.status(400).json({ error: "name must be text " });
    }

    if (typeof url !== "string") {
      return res.status(400).json({ error: "url must be text " });
    }

    if (name.trim().length < 2 || name.trim().length > 40) {
      return res.status(400).json({ error: "name must be 2 to 40 characters" });
    }

    if (url.trim().length > 500) {
      return res.status(400).json({ error: "URL must be at most 500 characters" });
    }

    // web address check
    let parsed: URL;
    try {
      parsed = new URL(url.trim());
    } catch {
      return res.status(400).json({ error: "url must be a valid web address" });
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return res.status(400).json({ error: "url must start with http:// or https://" });
    }

    try {
      const monitor = await prisma.monitor.create({
        data: { name: name.trim(), url: url.trim(), intervalMin: intervalMin ?? 5 },
      });

      return res.status(201).json({ monitor });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({ error: "That website is already being monitored" });
      }
      console.log(error);
      return res.status(500).json({ error: "Something went wrong" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
