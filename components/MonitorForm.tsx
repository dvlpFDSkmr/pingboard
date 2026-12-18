import { useState } from "react";

type Props = {
  errors: Record<string, string>;
  onSubmit: (data: { name: string; url: string; intervalMin: number }) => Promise<boolean>;
};

export default function MonitorForm({ errors, onSubmit }: Props) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [intervalMin, setIntervalMin] = useState("5");
  const [saving, setSaving] = useState(false);

  // Prevent duplicate submissions while the parent page is saving the monitor.
  async function submit() {
    if (saving) return;

    setSaving(true);
    try {
      const saved = await onSubmit({ name, url, intervalMin: Number(intervalMin) });
      if (saved) {
        setName("");
        setUrl("");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card form-card" aria-label="Add a website monitor">
      <div className="form-heading">
        <div>
          <p className="eyebrow">NEW MONITOR</p>
          <h2 className="section-title">Add a website</h2>
          <p className="form-description">Enter a name and URL to start tracking availability.</p>
        </div>
      </div>
      <div className="form">
        <div className="field">
          <input aria-label="Monitor name" className={errors.name ? "input-error" : ""} placeholder="Name (e.g. Google)" value={name} onChange={(event) => setName(event.target.value)} />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>
        <div className="field">
          <input aria-label="Website URL" className={errors.url ? "input-error" : ""} placeholder="https://..." value={url} onChange={(event) => setUrl(event.target.value)} />
          {errors.url && <p className="field-error">{errors.url}</p>}
        </div>
        <div className="field small">
          <select aria-label="Check interval" value={intervalMin} onChange={(event) => setIntervalMin(event.target.value)}>
            <option value="1">Every 1 min</option>
            <option value="5">Every 5 min</option>
            <option value="10">Every 10 min</option>
            <option value="30">Every 30 min</option>
          </select>
          {errors.intervalMin && <p className="field-error">{errors.intervalMin}</p>}
        </div>
        <button className="btn" onClick={submit} disabled={saving}>
          {saving ? "Adding..." : "+ Add monitor"}
        </button>
      </div>
    </section>
  );
}
