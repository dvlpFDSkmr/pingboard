import Link from "next/link";
import type { PublicUser } from "@/types";

type Props = {
  user: PublicUser;
  onLogout: () => void;
};

export default function Navbar({ user, onLogout }: Props) {
  return (
    <header className="navbar">
      <Link href="/" className="brand">PingBoard</Link>
      <nav className="nav-right" aria-label="Main navigation">
        {user.role === "ADMIN" && <Link href="/admin">Admin</Link>}
        <span title={user.email}>{user.email}</span>
        <span className={user.role === "ADMIN" ? "role-badge admin" : "role-badge"}>{user.role}</span>
        <button className="btn btn-light" onClick={onLogout}>Log out</button>
      </nav>
    </header>
  );
}
