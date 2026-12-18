import jwt, { type JwtPayload } from "jsonwebtoken";
const SECRET = process.env.JWT_SECRET;
function secret() {
  if (!SECRET) throw new Error("JWT_SECRET is not configured");
  return SECRET;
}
// JWTs contain an identifier, not private user data; the signature prevents tampering.
export function signToken(userId: number) {
  return jwt.sign({ userId }, secret(), { expiresIn: "2h" });
}
export function verifyToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, secret()) as JwtPayload & { userId?: number };
    return Number.isInteger(payload.userId) && Number(payload.userId) > 0 ? Number(payload.userId) : null;
  } catch {
    return null;
  }
}
