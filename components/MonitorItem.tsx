import Link from "next/link";
import type { MonitorView } from "@/types";
import { timeAgo } from "@/lib/timeAgo";
import { colorOf, isDown } from "@/lib/monitorUi";
type Props = {
  monitor: MonitorView; busy: boolean;
  onCheck: (id: number) => void;
  onToggle: (monitor: MonitorView) => void;
  onDelete: (monitor: MonitorView) => void;
  onDownload: (monitor: MonitorView) => void;
};
// A single monitor row: status, recent heartbeat, response time and available actions.
export default function MonitorItem({ monitor, busy, onCheck, onToggle, onDelete, onDownload }: Props) {
  const color = colorOf(monitor.status);
  const isDue = monitor.due && monitor.active;
  const subText = isDue ? "Due for a check" : monitor.lastCheck ? `Checked ${timeAgo(monitor.lastCheck.createdAt)}` : "Never checked";
  const response = monitor.lastCheck?.ok ? `${monitor.lastCheck.responseMs} ms` : "-";
  const classes = ["item", !monitor.active ? "paused" : "", isDown(monitor) ? "down" : ""].filter(Boolean).join(" ");
  return (
    <div className={classes}>
      <span className="dot" style={{ background: color }} />
      <span className="badge" style={{ background: color }}>{monitor.status}</span>
      <Link href={`/monitors/${monitor.id}`} className="item-main">
        <div className="item-name">{monitor.name}{monitor.active ? "" : " (paused)"}</div>
        <div className="item-url">{monitor.url}</div>
        <div className={isDue ? "item-sub due" : "item-sub"}>{subText}</div>
      </Link>
      <div className="strip">{monitor.recent.map((ok, i) => <span key={i} className={ok ? "beat ok" : "beat bad"} />)}</div>
      <span className="item-time">{response}</span>
      <div className="item-actions">
        <button className="btn btn-light btn-small" disabled={busy} onClick={() => onCheck(monitor.id)}>{busy ? "Checking..." : "Check now"}</button>
        <button className="btn btn-light btn-small" onClick={() => onToggle(monitor)}>{monitor.active ? "Pause" : "Resume"}</button>
        {monitor.status !== "DOWN" && <button className="btn btn-light btn-small" onClick={() => onDownload(monitor)}>Download PDF</button>}
        <button className="btn btn-danger btn-small" onClick={() => onDelete(monitor)}>Delete</button>
      </div>
    </div>
  );
}
