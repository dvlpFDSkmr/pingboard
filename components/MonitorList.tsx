import type { MonitorView } from "@/types";
import MonitorItem from "@/components/MonitorItem";
type Props = {
  monitors: MonitorView[]; busyId: number | null;
  onCheck: (id: number) => void; onToggle: (monitor: MonitorView) => void;
  onDelete: (monitor: MonitorView) => void; onDownload: (monitor: MonitorView) => void;
  emptyText?: string;
};
export default function MonitorList({ monitors, busyId, onCheck, onToggle, onDelete, onDownload, emptyText }: Props) {
  if (!monitors.length) return <div className="card"><p className="empty">{emptyText ?? "No monitors yet. Add one above!"}</p></div>;
  return <div className="card list">{monitors.map((m) => (
    <MonitorItem key={m.id} monitor={m} busy={busyId === m.id} onCheck={onCheck} onToggle={onToggle} onDelete={onDelete} onDownload={onDownload} />
  ))}</div>;
}
