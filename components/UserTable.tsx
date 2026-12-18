import type { AdminUser } from "@/types";
type Props = {
  users: AdminUser[]; meId: number;
  onToggleRole: (u: AdminUser) => void;
  onToggleActive: (u: AdminUser) => void;
};
export default function UserTable({ users, meId, onToggleRole, onToggleActive }: Props) {
  return <div className="card table-wrap"><table className="table">
    <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Monitors</th><th>Actions</th></tr></thead>
    <tbody>{users.map((u) => <tr key={u.id}>
      <td>{u.name}</td><td>{u.email}</td>
      <td><span className={u.role === "ADMIN" ? "role-badge admin" : "role-badge"}>{u.role}</span></td>
      <td>{u.active ? "Active" : <span className="tag-off">Disabled</span>}</td>
      <td>{u.monitorCount}</td>
      <td>{u.id !== meId && <>
        <button className="btn btn-light btn-small" onClick={() => onToggleRole(u)}>{u.role === "ADMIN" ? "Make user" : "Make admin"}</button>{" "}
        <button className={u.active ? "btn btn-danger btn-small" : "btn btn-light btn-small"} onClick={() => onToggleActive(u)}>{u.active ? "Disable" : "Enable"}</button>
      </>}</td>
    </tr>)}</tbody>
  </table></div>;
}
