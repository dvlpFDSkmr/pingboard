import { useEffect, useMemo, useState } from "react";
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

  // Load the monitor list from the API.
  async function loadMonitors() {
    const { ok, data } = await apiFetch("/api/monitors");

    if (ok && data !== null) {
      setMonitors(data as unknown as MonitorView[]);
    }
  }

  // Load dashboard summary information from the API.
  async function loadSummary() {
    const { ok, data } = await apiFetch("/api/summary");

    if (ok && data !== null) {
      setSummary(data as unknown as Summary);
    }
  }

  // Refresh both dashboard data sets after server-side changes.
  async function refresh() {
    await Promise.all([loadMonitors(), loadSummary()]);
  }

  // Load initial dashboard data when the authenticated user becomes available.
  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    async function loadDashboard() {
      const [monitorsResult, summaryResult] = await Promise.all([apiFetch("/api/monitors"), apiFetch("/api/summary")]);

      // Ignore results if this effect has already been cleaned up.
      if (cancelled) return;

      if (monitorsResult.ok && monitorsResult.data !== null) {
        setMonitors(monitorsResult.data as unknown as MonitorView[]);
      }

      if (summaryResult.ok && summaryResult.data !== null) {
        setSummary(summaryResult.data as unknown as Summary);
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Run an immediate check for one monitor and refresh dashboard data.
  async function checkNow(id: number) {
    setBusyId(id);

    try {
      const { ok, data } = await apiFetch("/api/monitors/" + id + "/check", {
        method: "POST",
      });

      if (!ok) {
        setNotice({
          kind: "error",
          text: data?.error ?? "Check failed",
        });
      } else {
        const succeeded = data?.ok === true;

        setNotice({
          kind: succeeded ? "ok" : "error",
          text: succeeded ? "Check completed" : "Website is DOWN",
        });
      }

      await refresh();
    } catch {
      setNotice({
        kind: "error",
        text: "Something went wrong while checking the monitor",
      });
    } finally {
      setBusyId(null);
    }
  }

  // Pause or resume a monitor.
  async function toggleActive(m: MonitorView) {
    try {
      const { ok, data } = await apiFetch(`/api/monitors/${m.id}`, {
        method: "PATCH",
        body: { active: !m.active },
      });

      if (!ok) {
        setNotice({
          kind: "error",
          text: data?.error ?? "Could not update monitor",
        });
      } else {
        setNotice({
          kind: "ok",
          text: m.active ? "Monitor paused" : "Monitor resumed",
        });
      }

      await refresh();
    } catch {
      setNotice({
        kind: "error",
        text: "Something went wrong while updating the monitor",
      });
    }
  }

  // Delete a monitor after user confirmation.
  async function removeMonitor(m: MonitorView) {
    if (!window.confirm(`Delete ${m.name} and its history?`)) return;

    try {
      const { ok, status, data } = await apiFetch(`/api/monitors/${m.id}`, {
        method: "DELETE",
      });

      if (!ok) {
        setNotice({
          kind: "error",
          text: data?.error ?? `Delete failed (${status})`,
        });
      } else {
        setNotice({
          kind: "ok",
          text: `Deleted ${m.name}`,
        });
      }

      await refresh();
    } catch {
      setNotice({
        kind: "error",
        text: "Something went wrong while deleting the monitor",
      });
    }
  }

  // Map API validation errors to their corresponding form fields.
  async function addMonitor(data: { name: string; url: string; intervalMin: number }) {
    setFormErrors({});

    try {
      const result = await apiFetch("/api/monitors", {
        method: "POST",
        body: data,
      });

      if (result.status === 201) {
        setNotice({
          kind: "ok",
          text: `Added ${data.name}`,
        });

        await refresh();
        return true;
      }

      if (result.status === 400 && Array.isArray(result.data?.details)) {
        const next: Record<string, string> = {};

        for (const detail of result.data.details) {
          next[detail.field] = detail.message;
        }

        setFormErrors(next);
        return false;
      }

      setNotice({
        kind: "error",
        text: result.data?.error ?? "Could not add monitor",
      });

      return false;
    } catch {
      setNotice({
        kind: "error",
        text: "Something went wrong while adding the monitor",
      });

      return false;
    }
  }

  // Download PDF reports using fetch because the response is a binary file.
  async function downloadPdf(m: MonitorView) {
    try {
      const response = await fetch(`/api/monitors/${m.id}/checks?format=pdf`);

      if (!response.ok) {
        let message = "Could not download report";

        try {
          const data: unknown = await response.json();

          if (typeof data === "object" && data !== null && "error" in data && typeof data.error === "string") {
            message = data.error;
          }
        } catch {
          // Keep the default error message for non-JSON responses.
        }

        setNotice({
          kind: "error",
          text: message,
        });

        return;
      }

      const blob = await response.blob();
      const link = document.createElement("a");
      const objectUrl = URL.createObjectURL(blob);

      link.href = objectUrl;
      link.download = `monitor-${m.id}-report.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(objectUrl);
    } catch {
      setNotice({
        kind: "error",
        text: "Something went wrong while downloading the report",
      });
    }
  }

  // Check active monitors sequentially to avoid sending too many requests at once.
  async function checkAll() {
    const active = monitors.filter((m) => m.active);

    if (active.length === 0) {
      setNotice({
        kind: "error",
        text: "There are no active monitors to check",
      });
      return;
    }

    setCheckingAll(true);

    let succeeded = 0;

    try {
      for (const m of active) {
        const { status, data } = await apiFetch(`/api/monitors/${m.id}/check`, { method: "POST" });

        if (status === 201 && data?.ok === true) {
          succeeded++;
        }
      }
    } catch {
      setNotice({
        kind: "error",
        text: "Some monitor checks could not be completed",
      });
    } finally {
      setCheckingAll(false);
      await refresh();
    }

    setNotice({
      kind: "ok",
      text: `${succeeded} of ${active.length} checks succeeded`,
    });
  }

  // Calculate the number of monitors currently reported as down.
  const downCount = summary?.down ?? 0;

  // Apply search, status filtering, and sorting to the monitor list.
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    return [...monitors]
      .filter((m) => m.name.toLowerCase().includes(term))
      .filter((m) => {
        if (filter === "ALL") return true;
        if (filter === "PAUSED") return !m.active;
        if (filter === "UP") return m.active && m.status === "UP";

        return isDown(m);
      })
      .sort((a, b) => {
        if (sortBy === "NAME") {
          return a.name.localeCompare(b.name);
        }

        if (sortBy === "RESPONSE") {
          const ra = a.lastCheck?.ok ? a.lastCheck.responseMs : null;

          const rb = b.lastCheck?.ok ? b.lastCheck.responseMs : null;

          if (ra === null && rb === null) return 0;
          if (ra === null) return 1;
          if (rb === null) return -1;

          return ra - rb;
        }

        const rank = (m: MonitorView) => {
          if (!m.active) return 3;
          if (m.status === "DOWN") return 0;
          if (m.status === "UNKNOWN") return 1;

          return 2;
        };

        return rank(a) - rank(b);
      });
  }, [monitors, search, filter, sortBy]);

  // Show a loading state while authentication is being resolved.
  if (!user) {
    return <p className="empty">Loading...</p>;
  }

  return (
    <>
      <Head>
        <title>Dashboard · PingBoard</title>
      </Head>

      <Navbar user={user} onLogout={logout} />

      <main className="page dashboard-page">
        <header className="page-heading">
          <div>
            <p className="eyebrow">OVERVIEW</p>
            <h1>Website monitoring</h1>
            <p className="page-subtitle">Keep an eye on availability and response times across your websites.</p>
          </div>

          <span className="live-indicator">
            <i /> Monitoring workspace
          </span>
        </header>

        {notice && <Notice kind={notice.kind} text={notice.text} onClose={() => setNotice(null)} />}

        {downCount > 0 && (
          <div className="down-banner">
            {downCount} {downCount === 1 ? "website is" : "websites are"} DOWN
          </div>
        )}

        {summary && (
          <div className="stats">
            <StatsCard label="Total" value={summary.total} />
            <StatsCard label="Up" value={summary.up} color="#16a34a" />
            <StatsCard label="Down" value={summary.down} color="#dc2626" />
            <StatsCard
              label="Avg response"
              value={summary.avgResponseMs === null ? "-" : `${summary.avgResponseMs} ms`}
            />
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
          <input
            aria-label="Search monitors by name"
            placeholder="Search by name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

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
