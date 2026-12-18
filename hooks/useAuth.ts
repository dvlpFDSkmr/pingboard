import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import type { PublicUser } from "@/types";
import { apiFetch } from "@/lib/api";
// Shared client-side session state for pages that require an authenticated user.
export function useAuth() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  useEffect(() => {
    let alive = true;
    // The server validates the HttpOnly cookie; the page never reads the JWT itself.
    async function loadUser() {
      const { ok, data } = await apiFetch("/api/auth/me");
      if (ok && alive) setUser(data.user);
    }
    void loadUser();
    return () => { alive = false; };
  }, []);
  async function logout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }
  return { user, logout };
}
