type Props = {
  kind: "ok" | "error";
  text: string;
  onClose: () => void;
};

export default function Notice({ kind, text, onClose }: Props) {
  return (
    <div className={kind === "ok" ? "notice notice-ok" : "notice notice-error"} role={kind === "error" ? "alert" : "status"}>
      <span>{text}</span>
      <button type="button" aria-label="Close notice" onClick={onClose}>×</button>
    </div>
  );
}
