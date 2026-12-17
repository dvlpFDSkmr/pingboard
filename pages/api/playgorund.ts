import { prisma } from "@/lib/prisma";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function playgorund(req: NextApiRequest, res: NextApiResponse) {
  const result = await prisma.monitor.findMany();
  return res.status(200).json({ result });
}
