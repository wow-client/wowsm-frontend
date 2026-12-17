"use client";

import { useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import { api } from "@/lib/api";
import type { ServiceStatus } from "@/lib/types";
import ui from "@/styles/ui.module.scss";

function ServicesPage() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.services().then(setServices).catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>Serviços</h1>
          <p className={ui.pageSubtitle}>Status dos containers do AzerothCore</p>
        </div>
      </div>
      {error && <p className={ui.error}>{error}</p>}
      <div className={ui.card}>
        <table className={ui.table}>
          <thead>
            <tr><th>Container</th><th>Estado</th><th>Status</th><th>Imagem</th></tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.name}>
                <td>{s.name}</td>
                <td>
                  <span className={s.state === "running" ? ui.badgeSuccess : ui.badgeDanger}>{s.state}</span>
                </td>
                <td className={ui.muted}>{s.status}</td>
                <td className={ui.muted}>{s.image ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={ui.muted} style={{ marginTop: 12 }}>
        Para controlar os containers (start/stop), habilite DOCKER_MANAGEMENT_ENABLED=true e monte o socket do Docker.
      </p>
    </div>
  );
}

export default function Page() {
  return <AuthGuard><ServicesPage /></AuthGuard>;
}
