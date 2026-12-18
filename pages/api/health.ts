import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log(`Method : ${req.method}, URL : ${req.url}`);

  if (req.method === "GET") {
    // return res.status(200).json({
    //   Status: "ok",
    //   time: new Date().toISOString(),
    // });

    return res.status(200).send("OK");
  }

  return res.status(405).json({ error: "Method not allowrd" });
}
