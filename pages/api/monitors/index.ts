import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { NextApiRequest, NextApiResponse } from "next";

// for all monitors
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // fetch each monitor with its latest checks
  if (req.method === "GET") {
    console.log("[monitors] 1/6 receive");
    const where: { active?: boolean } = {};
    if (req.query.active === "true") where.active = true;
    if (req.query.active === "false") where.active = false;

    const limit = Number(req.query.limit) || undefined;

    console.log("[monitors] 4/6 db query");
    const allMonitors = await prisma.monitor.findMany({
      where,
      take: limit,
      orderBy: { id: "asc" },
      include: {
        check: { orderBy: { id: "desc" }, take: 10 },
      },
    });

    console.log("[monitors] 6/6 send");
    return res.status(200).json({ allMonitors });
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
