// Centralized request validation keeps API rules consistent across create, replace and partial-update routes.
import type { FieldError } from "@/types";
export type ValidateMode = "create" | "replace" | "update";
const ALLOWED_INTERVALS = [1, 5, 10, 30];
type Body = Record<string, unknown>;

function isBodyObject(value: unknown): value is Body {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isMissing(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === "string" && value.trim() === "");
}

export function validateMonitor(input: unknown, mode: ValidateMode): FieldError[] {
  const errors: FieldError[] = [];
  if (!isBodyObject(input)) return [{ field: "body", message: "Send a JSON object" }];
  const body = input;
  const allowed = mode === "create" ? ["name", "url", "intervalMin"] : ["name", "url", "intervalMin", "active"];
  const required = mode === "create" ? ["name", "url"] : mode === "replace" ? allowed : [];
  for (const field of required) {
    if (isMissing(body[field])) errors.push({ field, message: `${field} is required` });
  }
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) errors.push({ field: key, message: "unknown field" });
  }
  const skip = (field: string) => body[field] === undefined || (required.includes(field) && isMissing(body[field]));
  if (!skip("name")) {
    if (typeof body.name !== "string") errors.push({ field: "name", message: "name must be text" });
    else if (body.name.trim().length < 2 || body.name.trim().length > 40)
      errors.push({ field: "name", message: "name must be 2 to 40 characters" });
  }
  if (!skip("url")) {
    if (typeof body.url !== "string") errors.push({ field: "url", message: "url must be text" });
    else if (body.url.trim().length > 500) errors.push({ field: "url", message: "url must be at most 500 characters" });
    else {
      try {
        const parsed = new URL(body.url.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
          errors.push({ field: "url", message: "url must start with http or https" });
      } catch {
        errors.push({ field: "url", message: "url must be a valid web address" });
      }
    }
  }
  if (!skip("intervalMin")) {
    if (typeof body.intervalMin !== "number" || !Number.isInteger(body.intervalMin))
      errors.push({ field: "intervalMin", message: "intervalMin must be a whole number" });
    else if (!ALLOWED_INTERVALS.includes(body.intervalMin))
      errors.push({ field: "intervalMin", message: "intervalMin must be 1, 5, 10 or 30" });
  }
  if (!skip("active") && typeof body.active !== "boolean")
    errors.push({ field: "active", message: "active must be true or false" });
  if (mode === "update" && !allowed.some((field) => body[field] !== undefined))
    errors.push({ field: "body", message: "send at least one field to change" });
  return errors;
}

export function parseId(value: unknown): number | null {
  if (Array.isArray(value)) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 2147483647) return null;
  return n;
}
export function parseLimit(value: unknown, fallback = 10, max = 50): number | null {
  if (value === undefined) return fallback;
  if (Array.isArray(value)) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) return null;
  return n;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateRegister(input: unknown): FieldError[] {
  const errors: FieldError[] = [];
  if (!isBodyObject(input)) return [{ field: "body", message: "Send a JSON object" }];
  const body = input;
  const required = ["name", "email", "password"];
  for (const field of required) if (isMissing(body[field])) errors.push({ field, message: `${field} is required` });
  for (const key of Object.keys(body)) if (!required.includes(key)) errors.push({ field: key, message: "unknown field" });
  if (!isMissing(body.name) && (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 40))
    errors.push({ field: "name", message: "name must be 2 to 40 characters" });
  if (!isMissing(body.email)) {
    if (typeof body.email !== "string" || body.email.trim().length > 100 || !EMAIL_PATTERN.test(body.email.trim()))
      errors.push({ field: "email", message: "email must be a valid email address" });
  }
  if (!isMissing(body.password)) {
    if (typeof body.password !== "string") errors.push({ field: "password", message: "password must be text" });
    else if (body.password.length < 8) errors.push({ field: "password", message: "password must be at least 8 characters" });
    else if (Buffer.byteLength(body.password, "utf8") > 72) errors.push({ field: "password", message: "password must be at most 72 characters" });
  }
  return errors;
}
export function validateLogin(input: unknown): FieldError[] {
  const errors: FieldError[] = [];
  if (!isBodyObject(input)) return [{ field: "body", message: "Send a JSON object" }];
  if (isMissing(input.email)) errors.push({ field: "email", message: "email is required" });
  if (typeof input.email !== "string" || !EMAIL_PATTERN.test(input.email.trim()))
    errors.push({ field: "email", message: "email must be a valid email address" });
  if (isMissing(input.password)) errors.push({ field: "password", message: "password is required" });
  if (typeof input.password !== "string") errors.push({ field: "password", message: "password must be text" });
  return errors;
}
export function validateChangePassword(input: unknown): FieldError[] {
  const errors: FieldError[] = [];
  if (!isBodyObject(input)) return [{ field: "body", message: "Send a JSON object" }];
  if (typeof input.currentPassword !== "string" || !input.currentPassword)
    errors.push({ field: "currentPassword", message: "currentPassword is required" });
  if (typeof input.newPassword !== "string" || input.newPassword.length < 8)
    errors.push({ field: "newPassword", message: "newPassword must be at least 8 characters" });
  if (typeof input.newPassword === "string" && Buffer.byteLength(input.newPassword, "utf8") > 72)
    errors.push({ field: "newPassword", message: "newPassword must be at most 72 characters" });
  return errors;
}
export function validateUserUpdate(input: unknown): FieldError[] {
  if (!isBodyObject(input)) return [{ field: "body", message: "Send a JSON object" }];
  const errors: FieldError[] = [];
  const allowed = ["role", "active"];
  for (const key of Object.keys(input)) if (!allowed.includes(key)) errors.push({ field: key, message: "unknown field" });
  if (input.role !== undefined && input.role !== "USER" && input.role !== "ADMIN")
    errors.push({ field: "role", message: "role must be USER or ADMIN" });
  if (input.active !== undefined && typeof input.active !== "boolean")
    errors.push({ field: "active", message: "active must be true or false" });
  if (input.role === undefined && input.active === undefined)
    errors.push({ field: "body", message: "send role or active to change" });
  return errors;
}
