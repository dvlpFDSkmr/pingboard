import { useCallback, useEffect, useMemo, useState } from "react";
import Head from "next/head";
import type { MonitorView, Summary } from "@/types";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { isDown } from "@/lib/monitorUi";
import Navbar from "@/components/Navbar";
import Notice from "@/components/Notice";
import StatsCard from "@/components/StatsCard";
import MonitorForm from "@/components/MonitorForm";
import MonitorList from "@/components/MonitorList";

type Filter = "ALL" | "UP" | "DOWN" | "PAUSED";
type SortBy = "STATUS" | "NAME" | "RESPONSE";
type NoticeState = { kind: "ok" | "error"; text: string } | null;

const STATUS_RANK = (m: MonitorView) =>
  !m.active ? 3 : m.status === "DOWN" ? 0 : m.status === "UNKNOWN" ? 1 : 2;

export default function Home() {
  const { user, logout } = useAuth();
  const [monitors, setMonitors] = useState<MonitorView[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [sortBy, setSortBy] = useState<SortBy>("STATUS");
  const [checkingAll, setCheckingAll] = useState(false);

  const refresh = useCallback(async (isCancelled = () => false) => {
    const [mRes, sRes] = await Promise.all([
      apiFetch("/api/monitors"),
      apiFetch("/api/summary"),
    ]);
    if (isCancelled()) return;
    if (mRes.ok && mRes.data !== null) setMonitors(mRes.data as unknown as MonitorView[]);
    if (sRes.ok && sRes.data !== null) setSummary(sRes.data as unknown as Summary);
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void refresh(() => cancelled);
    return () => { cancelled = true; };
  }, [user, refresh]);

  async function runAction(
    url: string,
    options: { method: string; body?: object },
    getSuccessNotice: (data: any) => NoticeState,
    fallbackError: string
  ) {
    try {
      const { ok, status, data } = await apiFetch(url, options);
      setNotice(
        ok
          ? getSuccessNotice(data)
          : { kind: "error", text: data?.error ?? `${fallbackError} (${status})` }
      );
      await refresh();
    } catch {
      setNotice({ kind: "error", text: fallbackError });
    }
  }

  async function checkNow(id: number) {
    setBusyId(id);
    try {
      await runAction(
        `/api/monitors/${id}/check`,
        { method: "POST" },
        (d) => ({ kind: d?.ok === true ? "ok" : "error", text: d?.ok === true ? "Check completed" : "Website is DOWN" }),
        "Check failed"
      );
    } finally {
      setBusyId(null);
    }
  }

  const toggleActive = (m: MonitorView) =>
    runAction(
      `/api/monitors/${m.id}`,
      { method: "PATCH", body: { active: !m.active } },
      () => ({ kind: "ok", text: m.active ? "Monitor paused" : "Monitor resumed" }),
      "Could not update monitor"
    );

  async function removeMonitor(m: MonitorView) {
    if (!window.confirm(`Delete ${m.name} and its history?`)) return;
    await runAction(
      `/api/monitors/${m.id}`,
      { method: "DELETE" },
      () => ({ kind: "ok", text: `Deleted ${m.name}` }),
      "Delete failed"
    );
  }

  async function addMonitor(data: { name: string; url: string; intervalMin: number }) {
    setFormErrors({});
    try {
      const res = await apiFetch("/api/monitors", { method: "POST", body: data });
      if (res.status === 201) {
        setNotice({ kind: "ok", text: `Added ${data.name}` });
        await refresh();
        return true;
      }
      if (res.status === 400 && Array.isArray(res.data?.details)) {
        const next: Record<string, string> = {};
        for (const d of res.data.details) next[d.field] = d.message;
        setFormErrors(next);
        return false;
      }
      setNotice({ kind: "error", text: res.data?.error ?? "Could not add monitor" });
      return false;
    } catch {
      setNotice({ kind: "error", text: "Something went wrong while adding the monitor" });
      return false;
    }
  }

  async function downloadPdf(m: MonitorView) {
    try {
      const res = await fetch(`/api/monitors/${m.id}/checks?format=pdf`);
      if (!res.ok) {
        let message = "Could not download report";
        try {
          const data: unknown = await res.json();
          if (typeof data === "object" && data !== null && "error" in data && typeof data.error === "string") {
            message = data.error;
          }
        } catch {}
        setNotice({ kind: "error", text: message });
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: `monitor-${m.id}-report.pdf` });
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setNotice({ kind: "error", text: "Something went wrong while downloading the report" });
    }
  }

  async function checkAll() {
    const active = monitors.filter((m) => m.active);
    if (!active.length) {
      setNotice({ kind: "error", text: "There are no active monitors to check" });
      return;
    }
    setCheckingAll(true);
    let succeeded = 0;
    try {
      for (const m of active) {
        const { status, data } = await apiFetch(`/api/monitors/${m.id}/check`, { method: "POST" });
        if (status === 201 && data?.ok === true) succeeded++;
      }
    } catch {
      setNotice({ kind: "error", text: "Some monitor checks could not be completed" });
    } finally {
      setCheckingAll(false);
      await refresh();
    }
    setNotice({ kind: "ok", text: `${succeeded} of ${active.length} checks succeeded` });
  }

  const downCount = summary?.down ?? 0;

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return monitors
      .filter((m) => m.name.toLowerCase().includes(term))
      .filter((m) => {
        if (filter === "ALL") return true;
        if (filter === "PAUSED") return !m.active;
        if (filter === "UP") return m.active && m.status === "UP";
        return isDown(m);
      })
      .sort((a, b) => {
        if (sortBy === "NAME") return a.name.localeCompare(b.name);
        if (sortBy === "RESPONSE") {
          const ra = a.lastCheck?.ok ? a.lastCheck.responseMs : null;
          const rb = b.lastCheck?.ok ? b.lastCheck.responseMs : null;
          if (ra === null && rb === null) return 0;
          if (ra === null) return 1;
          if (rb === null) return -1;
          return ra - rb;
        }
        return STATUS_RANK(a) - STATUS_RANK(b);
      });
  }, [monitors, search, filter, sortBy]);

  if (!user) return <p className="empty">Loading...</p>;

  return (
    <>
      <Head><title>Dashboard · PingBoard</title></Head>
      <Navbar user={user} onLogout={logout} />
      <main className="page dashboard-page">
        <header className="page-heading">
          <div>
            <p className="eyebrow">OVERVIEW</p>
            <h1>Website monitoring</h1>
            <p className="page-subtitle">Keep an eye on availability and response times across your websites.</p>
          </div>
          <span className="live-indicator"><i /> Monitoring workspace</span>
        </header>

        {notice && <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />}
        {downCount > 0 && <div className="down-banner">{downCount} {downCount === 1 ? "website is" : "websites are"} DOWN</div>}

        {summary && (
          <div className="stats">
            <StatsCard label="Total" value={summary.total} />
            <StatsCard label="Up" value={summary.up} color="#16a34a" />
            <StatsCard label="Down" value={summary.down} color="#dc2626" />
            <StatsCard label="Avg response" value={summary.avgResponseMs === null ? "-" : `${summary.avgResponseMs} ms`} />
          </div>
        )}

        <MonitorForm errors={formErrors} onSubmit={addMonitor} />

        <div className="section-heading">
          <h2 className="section-title">My monitors</h2>
          <button className="btn btn-small" disabled={checkingAll} onClick={checkAll}>
            {checkingAll ? "Checking all..." : "Check All"}
          </button>
        </div>

        <div className="controls">
          <input aria-label="Search monitors by name" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
            <option value="ALL">All states</option>
            <option value="UP">Up</option>
            <option value="DOWN">Down</option>
            <option value="PAUSED">Paused</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)}>
            <option value="STATUS">Sort: Status</option>
            <option value="NAME">Sort: Name</option>
            <option value="RESPONSE">Sort: Response time</option>
          </select>
        </div>

        <MonitorList
          monitors={visible}
          busyId={busyId}
          onCheck={checkNow}
          onToggle={toggleActive}
          onDelete={removeMonitor}
          onDownload={downloadPdf}
          emptyText={monitors.length > 0 ? "No monitors match your search or filter." : undefined}
        />
      </main>
    </>
  );
}
