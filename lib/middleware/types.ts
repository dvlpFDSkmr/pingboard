import type { NextApiRequest, NextApiResponse } from "next";
import type { Check, Monitor } from "@/generated/prisma/client";
import type { PublicUser } from "@/types";
export type ApiHandler = (req: NextApiRequest, res: NextApiResponse) => unknown | Promise<unknown>;
export type Middleware = (handler: ApiHandler) => ApiHandler;
export type AuthedRequest = NextApiRequest & { user: PublicUser };
export type MonitorWithChecks = Monitor & { checks: Check[] };
export type MonitorRequest = NextApiRequest & { monitor: MonitorWithChecks };
