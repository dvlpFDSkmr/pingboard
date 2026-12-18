import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import type { AdminUser } from "@/types";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import Navbar from "@/components/Navbar";
import Notice from "@/components/Notice";
import UserTable from "@/components/UserTable";
type NoticeState = { kind: "ok" | "error"; text: string } | null;
export default function AdminPage() {
  const { user: me, logout } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [forbidden, setForbidden] = useState(false);
  async function load() {
    const { status, data } = await apiFetch<AdminUser[]>("/api/admin/users");
    if (status === 403) { setForbidden(true); return; }
    if (Array.isArray(data)) setUsers(data);
    else if (status !== 401) setNotice({ kind: "error", text: data?.error ?? "Could not load users" });
  }
  async function updateUser(u: AdminUser, body: object, success: string) {
    const { ok, data } = await apiFetch(`/api/admin/users/${u.id}`, { method: "PATCH", body });
    setNotice({ kind: ok ? "ok" : "error", text: ok ? success : data?.error ?? "Update failed" });
    if (ok) await load();
  }
  function toggleRole(u: AdminUser) {
    return updateUser(u, { role: u.role === "ADMIN" ? "USER" : "ADMIN" }, `${u.name}'s role updated`);
  }
  function toggleActive(u: AdminUser) {
    return updateUser(u, { active: !u.active }, `${u.name}'s account updated`);
  }
  useEffect(() => { if (me) void load(); }, [me]);
  if (!me) return <p className="empty">Loading...</p>;
  return <>
    <Head><title>Admin · PingBoard</title></Head>
    <Navbar user={me} onLogout={logout} />
    <main className="page">
      {forbidden ? <><Notice kind="error" text="You are not allowed to see this page (admins only)." onClose={() => setForbidden(false)} /><Link href="/">Back to dashboard</Link></> : <>
        {notice && <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />}
        <div className="section-heading"><h1>Users</h1><Link href="/">Dashboard</Link></div>
        <UserTable users={users} meId={me.id} onToggleRole={toggleRole} onToggleActive={toggleActive} />
      </>}
    </main>
  </>;
}
