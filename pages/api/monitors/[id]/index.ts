// for one monitor
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { parseId, validateMonitor } from "@/lib/validate";
import { sendError } from "@/lib/sendError";
import type { NextApiRequest, NextApiResponse } from "next";

/*
req.body --> Object
req.query.id/name --> Text
*/
export default async function handle(req: NextApiRequest, res: NextApiResponse) {
  const id = parseId(req.query.id);

  if (id === null) {
    return sendError(res, 400, "id must be a positive whole number");
  }

  if (req.method === "GET") {
    const monitor = await prisma.monitor.findUnique({ where: { id } });
    if (monitor === null) {
      return sendError(res, 404, "Monitor not found");
    }
    // 200 : successful GET
    return res.status(200).json({ monitor });
  }

  if (req.method === "PUT") {
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.includes("application/json")) {
      return sendError(res, 412, "Content-Type must be application/json");
    }
    // caller name
    console.log(`${req.method} ${req.url} from ${req.headers["user-agent"]}`);

    // all four fields required, none may be unknown
    const errors = validateMonitor(req.body, "replace");
    if (errors.length > 0) {
      return sendError(res, 400, "Validation failed", errors);
    }

    const { name, url, intervalMin, active } = req.body;

    try {
      const updated = await prisma.monitor.update({
        where: { id },
        data: {
          name: name.trim(),
          url: url.trim(),
          intervalMin,
          active,
        },
      });

      return res.status(200).json({ updated });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        return sendError(res, 404, "record not found");
      } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return sendError(res, 409, "Used by another monitor");
      }
      console.error(error);
      return sendError(res, 500, "Something went wrong");
    }
  }

  if (req.method === "PATCH") {
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.includes("application/json")) {
      return sendError(res, 412, "Content-Type must be application/json");
    }
    // caller name
    console.log(`${req.method} ${req.url} from ${req.headers["user-agent"]}`);

    // none required, at least one must be present, no unknowns
    const errors = validateMonitor(req.body, "update");
    if (errors.length > 0) {
      return sendError(res, 400, "Validation failed", errors);
    }

    // build data only from fields present, trim name and url before saving
    const data: Prisma.MonitorUpdateInput = {};

    if (req.body.name !== undefined) data.name = req.body.name.trim();
    if (req.body.url !== undefined) data.url = req.body.url.trim();
    if (req.body.intervalMin !== undefined) data.intervalMin = req.body.intervalMin;
    if (req.body.active !== undefined) data.active = req.body.active;

    try {
      const updated = await prisma.monitor.update({
        where: { id },
        data,
      });

      return res.status(200).json({ updated });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        return sendError(res, 404, "record not found");
      } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return sendError(res, 409, "Used by another monitor");
      }
      console.error(error);
      return sendError(res, 500, "Something went wrong");
    }
  }

  if (req.method === "DELETE") {
    try {
      await prisma.monitor.delete({ where: { id } });
      return res.status(204).end();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        return sendError(res, 404, "record not found");
      }
      console.error(error);
      return sendError(res, 500, "Something went wrong");
    }
  }

  // 405 : Method not allowed
  return sendError(res, 405, "Method not allowed");
}