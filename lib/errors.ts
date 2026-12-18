import type { FieldError } from "@/types";
export class AppError extends Error {
  status: number;
  details?: FieldError[];
  constructor(status: number, message: string, details?: FieldError[]) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.details = details;
  }
}
