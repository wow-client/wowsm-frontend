"use client";

import { useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import { api } from "@/lib/api";
import type { DashboardSummary } from "@/lib/types";
import ui from "@/styles/ui.module.scss";

function Dashboard() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.dashboard().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className={ui.error}>{error}</p>;
  if (!data) return <p className={ui.muted}>Carregando resumo...</p>;

  const rateEntries = Object.entries(data.keyRates);

  return (
    <div>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>Dashboard</h1>
          <p className={ui.pageSubtitle}>Visão geral do servidor {data.serverName}</p>
        </div>
      </div>

      <div className={`${ui.grid} ${ui.grid3}`}>
        <div className={ui.card}>
          <h2 className={ui.cardTitle}>Realm</h2>
          <div className={ui.stat}>{data.keyRates.RealmID ?? "-"}</div>
          <div className={ui.muted}>ID do realm</div>
        </div>
        <div className={ui.card}>
          <h2 className={ui.cardTitle}>Porta World</h2>
          <div className={ui.stat}>{data.keyRates.WorldServerPort ?? "-"}</div>
          <div className={ui.muted}>TCP do worldserver</div>
        </div>
        <div className={ui.card}>
          <h2 className={ui.cardTitle}>Level máximo</h2>
          <div className={ui.stat}>{data.keyRates.MaxPlayerLevel ?? "-"}</div>
          <div className={ui.muted}>Configuração atual</div>
        </div>
      </div>

      <div style={{ marginTop: 16 }} className={`${ui.grid} ${ui.grid3}`}>
        {rateEntries.filter(([k]) => k.startsWith("Rate.")).map(([key, value]) => (
          <div className={ui.card} key={key}>
            <h2 className={ui.cardTitle}>{key}</h2>
            <div className={ui.stat}>{value ?? "-"}</div>
          </div>
        ))}
      </div>

      <div className={ui.card} style={{ marginTop: 16 }}>
        <h2 className={ui.cardTitle}>Serviços</h2>
        <table className={ui.table}>
          <thead>
            <tr><th>Container</th><th>Estado</th><th>Status</th></tr>
          </thead>
          <tbody>
            {data.services.map((s) => (
              <tr key={s.name}>
                <td>{s.name}</td>
                <td>
                  <span className={s.state === "running" ? ui.badgeSuccess : ui.badgeDanger}>{s.state}</span>
                </td>
                <td className={ui.muted}>{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={ui.card} style={{ marginTop: 16 }}>
        <h2 className={ui.cardTitle}>Arquivos de configuração</h2>
        <p className={ui.muted}>World: {data.worldPath}</p>
        <p className={ui.muted}>Auth: {data.authPath}</p>
      </div>
    </div>
  );
}

export default function Page() {
  return <AuthGuard><Dashboard /></AuthGuard>;
}
