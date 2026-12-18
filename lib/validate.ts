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

export function validateMonitor(body: unknown, mode: ValidateMode): FieldError[] {
  const errors: FieldError[] = [];

  if (!isBodyObject(body)) {
    errors.push({ field: "body", message: "request body must be an object" });
    return errors;
  }

  const allowed = mode === "create" ? ["name", "url", "intervalMin"] : ["name", "url", "intervalMin", "active"];
  const required = mode === "create" ? ["name", "url"] : mode === "replace" ? allowed : [];

  // 4. required
  for (const field of required) {
    if (isMissing(body[field])) {
      errors.push({ field, message: `${field} is required` });
    }
  }

  // 5. unknown fields
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) {
      errors.push({ field: key, message: "unknown field" });
    }
  }

  // 6. types and values (only if present and not already reported missing)
  const skip = (f: string) => body[f] === undefined || (required.includes(f) && isMissing(body[f]));

  const name = body.name;
  if (!skip("name")) {
    if (typeof name !== "string") {
      errors.push({ field: "name", message: "name must be text" });
    } else if (name.trim().length < 2 || name.trim().length > 40) {
      errors.push({ field: "name", message: "name must be 2 to 40 characters" });
    }
  }

  const url = body.url;
  if (!skip("url")) {
    if (typeof url !== "string") {
      errors.push({ field: "url", message: "url must be text" });
    } else if (url.trim().length > 500) {
      errors.push({ field: "url", message: "url must be at most 500 characters" });
    } else {
      let parsed: URL | null = null;
      try {
        parsed = new URL(url.trim());
      } catch {
        errors.push({ field: "url", message: "url must be a valid web address" });
      }
      if (parsed && parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        errors.push({ field: "url", message: "url must be a valid web address" });
      }
    }
  }

  const intervalMin = body.intervalMin;
  if (!skip("intervalMin")) {
    if (typeof intervalMin !== "number" || !Number.isInteger(intervalMin)) {
      errors.push({ field: "intervalMin", message: "intervalMin must be an integer" });
    } else if (!ALLOWED_INTERVALS.includes(intervalMin)) {
      errors.push({
        field: "intervalMin",
        message: "intervalMin must be one of 1, 5, 10, 30",
      });
    }
  }

  const active = body.active;
  if (!skip("active") && typeof active !== "boolean") {
    errors.push({ field: "active", message: "active must be true or false" });
  }

  // 7. update: at least one field
  if (mode === "update" && !allowed.some((f) => body[f] !== undefined)) {
    errors.push({ field: "body", message: "send at least one field to change" });
  }

  return errors;
}


export function parseId(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 2147483647) return null;
  return n;
}

export function parseLimit(value: unknown, fallback = 10, max = 50): number | null {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) return null;
  return n;
}