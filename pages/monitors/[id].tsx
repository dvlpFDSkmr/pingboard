import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import type { History, MonitorRow } from "@/types";
import { colorOf } from "@/lib/monitorUi";
import { apiFetch } from "@/lib/api";
import StatsCard from "@/components/StatsCard";

export default function MonitorDetailPage() {
  const router = useRouter();
  const [monitor, setMonitor] = useState<MonitorRow | null>(null);
  const [history, setHistory] = useState<History | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    if (!router.isReady) return;
    let alive = true;
    const id = router.query.id;

    Promise.all([
      apiFetch(`/api/monitors/${id}`),
      apiFetch(`/api/monitors/${id}/checks?limit=20`),
    ]).then(([mRes, hRes]) => {
      if (!alive) return;
      if (!mRes.ok || !hRes.ok || !mRes.data || !hRes.data) {
        if (mRes.status !== 401 && hRes.status !== 401) setState("missing");
        return;
      }
      setMonitor((mRes.data as unknown as { monitor: MonitorRow }).monitor);
      setHistory(hRes.data as unknown as History);
      setState("ready");
    });

    return () => { alive = false; };
  }, [router.isReady, router.query.id]);

  if (state === "loading") return <main className="page"><p className="empty">Loading...</p></main>;
  if (state === "missing" || !monitor || !history) {
    return <main className="page"><p>Monitor not found.</p><Link href="/">Back to dashboard</Link></main>;
  }

  const newest = history.checks[0] ?? null;
  const status = !newest ? "UNKNOWN" : newest.ok ? "UP" : "DOWN";

  return (
    <>
      <Head><title>{monitor.name} · PingBoard</title></Head>
      <main className="page detail-page">
        <Link href="/" className="back-link">← Back to dashboard</Link>
        <div className="detail-head">
          <h1>{monitor.name}</h1>
          <span className="badge" style={{ background: colorOf(status) }}>{status}</span>
        </div>
        <p className="detail-url">{monitor.url}</p>

        <div className="stats">
          <StatsCard label="Uptime" value={history.uptimePercent === null ? "-" : `${history.uptimePercent}%`} />
          <StatsCard label="Average response" value={history.avgResponseMs === null ? "-" : `${history.avgResponseMs} ms`} />
          <StatsCard label="Total checks" value={history.total} />
        </div>

        <p><a className="btn btn-light" href={`/api/monitors/${monitor.id}/checks?format=pdf`}>Download PDF</a></p>

        <h2 className="section-title">Heartbeat history</h2>
        <div className="card detail-strip strip">
          {[...history.checks].reverse().map((c) => <span key={c.id} className={c.ok ? "beat ok" : "beat bad"} />)}
        </div>

        <h2 className="section-title">Check history</h2>
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Time</th><th>Result</th><th>Status code</th><th>Response</th><th>Error</th></tr></thead>
            <tbody>
              {history.checks.map((c) => (
                <tr key={c.id}>
                  <td>{new Date(c.createdAt).toLocaleString()}</td>
                  <td className={c.ok ? "text-ok" : "text-bad"}>{c.ok ? "OK" : "FAIL"}</td>
                  <td>{c.statusCode ?? "-"}</td>
                  <td>{c.responseMs} ms</td>
                  <td>{c.error ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
