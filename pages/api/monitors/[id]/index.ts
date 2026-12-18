// for one monitor
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { NextApiRequest, NextApiResponse } from "next";

/*
req.body --> Object
req.query.id/name --> Text
*/
export default async function handle(req: NextApiRequest, res: NextApiResponse) {
  const id = Number(req.query.id);

  if (isNaN(id)) {
    // 400 : bad request
    return res.status(400).json({ error: "id must be a number" });
  }

  if (req.method === "GET") {
    const monitor = await prisma.monitor.findUnique({ where: { id } });
    if (monitor === null) {
      return res.status(404).json({ error: "Monitor not found" });
    }
    // 200 : successfull GET
    return res.status(200).json({ monitor });
  }

  if (req.method === "PUT") {
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.includes("application/json")) {
      return res.status(412).json({ error: "Content-Type must be application/json" });
    }
    // caller name
    console.log(`${req.method} ${req.url} from ${req.headers["user-agent"]}`);

    const { name, url, intervalMin, active } = req.body;
    if (name === undefined || url === undefined || intervalMin === undefined || active === undefined) {
      return res.status(400).json({ error: "PUT needs name, url, intervalMin and active" });
    }

    try {
      const updated = await prisma.monitor.update({
        where: { id },
        data: { name, url, intervalMin, active },
      });

      return res.status(200).json({ updated });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        return res.status(404).json({ error: "record not found" });
      } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({ error: "Used by another monitor" });
      }
      console.log(error);
      return res.status(500).json({ error: "Something went wrong" });
    }
  }

  if (req.method === "PATCH") {
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.includes("application/json")) {
      return res.status(412).json({ error: "Content-Type must be application/json" });
    }
    // caller name
    console.log(`${req.method} ${req.url} from ${req.headers["user-agent"]}`);

    const data: Prisma.MonitorUpdateInput = {};

    if (req.body.name !== undefined) data.name = req.body.name;
    if (req.body.url !== undefined) data.url = req.body.url;
    if (req.body.intervalMin !== undefined) data.intervalMin = req.body.intervalMin;
    if (req.body.active !== undefined) data.active = req.body.active;

    if (Object.keys(data).length === 0) return res.status(400).json({ error: "Send at least one field to change" });

    try {
      const updated = await prisma.monitor.update({
        where: { id },
        data,
      });

      return res.status(200).json({ updated });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        return res.status(404).json({ error: "record not found" });
      } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return res.status(409).json({ error: "Used by another monitor" });
      }
      console.log(error);
      return res.status(500).json({ error: "Something went wrong" });
    }
  }

  if (req.method === "DELETE") {
    try {
      await prisma.monitor.delete({ where: { id } });
      return res.status(204).end();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        return res.status(404).json({ error: "record not found" });
      }
      console.log(error);
      return res.status(500).json({ error: "Something went wrong" });
    }
  }
  // 405 : Method not allowed
  return res.status(405).json({ error: "Method not allowed" });
}
