"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken } from "@/lib/api";
import styles from "./AppShell.module.scss";

const nav = [
  { href: "/", label: "Dashboard", icon: "◆" },
  { href: "/config/world", label: "Config: World", icon: "⚙" },
  { href: "/config/auth", label: "Config: Auth", icon: "⚙" },
  { href: "/accounts", label: "Contas", icon: "👤" },
  { href: "/npcs", label: "NPCs", icon: "🧙" },
  { href: "/rules", label: "Regras / Termos", icon: "📜" },
  { href: "/services", label: "Serviços", icon: "▣" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  function logout() {
    clearToken();
    router.push("/login");
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brandIcon}>W</span>
          <span>WOWSM</span>
        </div>
        <div className={styles.navSection}>Administração</div>
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`${styles.navItem} ${pathname === item.href ? styles.navActive : ""}`}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
        <button className={`${styles.navItem} ${styles.logout}`} onClick={logout}>
          <span>⏻</span>
          <span>Sair</span>
        </button>
      </aside>
      <div className={styles.main}>
        <header className={styles.topbar}>
          <strong>World of Warcraft Server Manager</strong>
          <span style={{ color: "#8b949e" }}>AzerothCore • WotLK 3.3.5a</span>
        </header>
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
