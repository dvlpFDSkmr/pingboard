import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import type { History, MonitorRow } from "@/types";
import { colorOf } from "@/lib/monitorUi";

export default function MonitorDetailPage() {
  const router = useRouter();
  const [monitor, setMonitor] = useState<MonitorRow | null>(null);
  const [history, setHistory] = useState<History | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
  useEffect(() => {
    if (!router.isReady) return;
    let alive = true;
    async function load() {
      const id = router.query.id;
      const monitorResponse = await fetch(`/api/monitors/${id}`);
      if (monitorResponse.status === 401) { await router.replace("/login"); return; }
      if (!monitorResponse.ok) { if (alive) setState("missing"); return; }
      const monitorData = await monitorResponse.json();
      const historyResponse = await fetch(`/api/monitors/${id}/checks?limit=20`);
      if (!historyResponse.ok) { if (alive) setState("missing"); return; }
      const historyData = await historyResponse.json();
      if (alive) {
        setMonitor(monitorData.monitor);
        setHistory(historyData);
        setState("ready");
      }
    }
    void load();
    return () => { alive = false; };
  }, [router.isReady, router.query.id, router]);
  if (state === "loading") return <main className="page"><p className="empty">Loading...</p></main>;
  if (state === "missing" || !monitor || !history) return <main className="page"><p>Monitor not found.</p><Link href="/">Back to dashboard</Link></main>;
  const newest = history.checks[0] ?? null;
  const status = !newest ? "UNKNOWN" : newest.ok ? "UP" : "DOWN";
  const downloadUrl = `/api/monitors/${monitor.id}/checks?format=pdf`;
  return <>
    <Head><title>{monitor.name} · PingBoard</title></Head>
    <main className="page detail-page">
      <Link href="/" className="back-link">← Back to dashboard</Link>
      <div className="detail-head">
        <h1>{monitor.name}</h1><span className="badge" style={{ background: colorOf(status) }}>{status}</span>
      </div>
      <p className="detail-url">{monitor.url}</p>
      <div className="stats">
        <div className="card"><div className="stat-label">Uptime</div><div className="stat-value">{history.uptimePercent === null ? "-" : `${history.uptimePercent}%`}</div></div>
        <div className="card"><div className="stat-label">Average response</div><div className="stat-value">{history.avgResponseMs === null ? "-" : `${history.avgResponseMs} ms`}</div></div>
        <div className="card"><div className="stat-label">Total checks</div><div className="stat-value">{history.total}</div></div>
      </div>
      <p><a className="btn btn-light" href={downloadUrl}>Download PDF</a></p>
      <h2 className="section-title">Heartbeat history</h2>
      <div className="card detail-strip strip">{[...history.checks].reverse().map((c) => <span key={c.id} className={c.ok ? "beat ok" : "beat bad"} />)}</div>
      <h2 className="section-title">Check history</h2>
      <div className="card table-wrap"><table className="table">
        <thead><tr><th>Time</th><th>Result</th><th>Status code</th><th>Response</th><th>Error</th></tr></thead>
        <tbody>{history.checks.map((c) => <tr key={c.id}>
          <td>{new Date(c.createdAt).toLocaleString()}</td>
          <td className={c.ok ? "text-ok" : "text-bad"}>{c.ok ? "OK" : "FAIL"}</td>
          <td>{c.statusCode ?? "-"}</td><td>{c.responseMs} ms</td><td>{c.error ?? "-"}</td>
        </tr>)}</tbody>
      </table></div>
    </main>
  </>;
}
