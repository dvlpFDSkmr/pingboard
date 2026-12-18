type Props = {
  label: string;
  value: string | number;
  color?: string;
};

// Small, reusable summary tile used by the dashboard and monitor detail page.
export default function StatsCard({ label, value, color }: Props) {
  return (
    <div className="card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={color ? { color } : undefined}>{value}</div>
    </div>
  );
}
