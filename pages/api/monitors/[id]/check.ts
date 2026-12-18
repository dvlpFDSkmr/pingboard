// pages/api/monitors/[id]/check.ts
import { pingUrl } from "@/lib/checker";
import { prisma } from "@/lib/prisma";
import { toCheckInfo } from "@/lib/shape";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log(`[check] 1/6 receive ${req.method}`);

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  console.log("[check] 2/6 validate");
  const id = Number(req.query.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "id must be a number" });
  }

  const monitor = await prisma.monitor.findUnique({ where: { id } });
  if (monitor === null) {
    return res.status(404).json({ error: "Monitor not found" });
  }

  try {
    console.log(`[check] 3/6 process: pinging ${monitor.url}`);
    // checking via abordcontroller
    const outcome = await pingUrl(monitor.url);

    console.log("[check] 4/6 db query: saving the check");
    const saved = await prisma.check.create({ data: { monitorId: id, ...outcome } });

    console.log("[check] 5/6 shape");
    // returning shape
    const info = toCheckInfo(saved);

    console.log("[check] 6/6 send 201");
    return res.status(201).json(info);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ error: "Check failed" });
  }
}
