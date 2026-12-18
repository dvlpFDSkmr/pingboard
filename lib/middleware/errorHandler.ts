// Converts known application errors to safe HTTP responses and hides unexpected server details from clients.
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "@/lib/errors";
import { sendError } from "@/lib/sendError";
import type { Middleware } from "./types";
export const withErrorHandler: Middleware = (handler) => async (req, res) => {
  try {
    return await handler(req, res);
  } catch (error) {
    if (error instanceof AppError) return sendError(res, error.status, error.message, error.details);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return sendError(res, 409, "That already exists");
      if (error.code === "P2025") return sendError(res, 404, "Not found");
    }
    console.error(error);
    return sendError(res, 500, "Something went wrong");
  }
};
