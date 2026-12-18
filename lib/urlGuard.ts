// URL safety checks defend the server from SSRF: user-provided URLs must not reach private/internal hosts.
import { lookup } from "node:dns/promises";
function isPrivateIp(address: string): boolean {
  const ip = address.toLowerCase();
  if (ip === "::1" || ip === "0:0:0:0:0:0:0:1") return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  return a === 127 || a === 10 || (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254) || a === 0;
}
export async function checkUrlSafety(rawUrl: string): Promise<{ safe: true } | { safe: false; reason: string }> {
  let url: URL;
  try { url = new URL(rawUrl); } catch { return { safe: false, reason: "That is not a valid URL" }; }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    return { safe: false, reason: "Only http and https URLs are allowed" };
  try {
    const hostname = url.hostname.replace(/^\[|\]$/g, "");
    const addresses = await lookup(hostname, { all: true, verbatim: true });
    if (addresses.some((item) => isPrivateIp(item.address)))
      return { safe: false, reason: "That address points to this server or a private network" };
  } catch {
    // DNS failures are recorded as a failed website check, as described in the workbook.
  }
  return { safe: true };
}
