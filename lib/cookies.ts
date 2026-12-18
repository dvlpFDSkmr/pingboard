import type { NextApiResponse } from "next";
const TWO_HOURS = 60 * 60 * 2;
function cookieOptions() {
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${TWO_HOURS}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
}
export function setAuthCookie(res: NextApiResponse, token: string) {
  res.setHeader("Set-Cookie", `token=${encodeURIComponent(token)}; ${cookieOptions()}`);
}
export function clearAuthCookie(res: NextApiResponse) {
  res.setHeader("Set-Cookie", `token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
}
