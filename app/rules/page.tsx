"use client";

import { useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import { api, ApiError } from "@/lib/api";
import type { ServerRules } from "@/lib/types";
import ui from "@/styles/ui.module.scss";
import styles from "./rules.module.scss";

function RulesPage() {
  const [rules, setRules] = useState<ServerRules | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.rules().then(setRules).catch((e) => setError(e.message));
  }, []);

  function updateRule(index: number, field: "title" | "text", value: string) {
    if (!rules) return;
    const next = rules.rules.map((r, i) => (i === index ? { ...r, [field]: value } : r));
    setRules({ ...rules, rules: next });
  }

  async function save() {
    if (!rules) return;
    setError("");
    setMessage("");
    try {
      const saved = await api.saveRules(rules);
      setRules(saved);
      setMessage(`Regras salvas na versão ${saved.version}.`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha ao salvar regras");
    }
  }

  if (!rules) return <p className={ui.muted}>Carregando regras...</p>;

  return (
    <div>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>Regras / Termos do Servidor</h1>
          <p className={ui.pageSubtitle}>Exibidas na tela de login do painel (versão {rules.version})</p>
        </div>
        <button className={ui.button} onClick={save}>Salvar regras</button>
      </div>

      {message && <div className={ui.toast}>{message}</div>}
      {error && <div className={ui.error}>{error}</div>}

      <div className={ui.card}>
        <div className={styles.field}><label className={styles.label}>Título</label><input className={styles.input} value={rules.title} onChange={(e) => setRules({ ...rules, title: e.target.value })} /></div>
        <div className={styles.field}><label className={styles.label}>Introdução</label><textarea className={styles.input} rows={3} value={rules.intro} onChange={(e) => setRules({ ...rules, intro: e.target.value })} /></div>
        <label className={styles.accept}>
          <input type="checkbox" checked={rules.requireAcceptance} onChange={(e) => setRules({ ...rules, requireAcceptance: e.target.checked })} />
          Exigir aceite no login
        </label>

        <h2 className={ui.cardTitle} style={{ marginTop: 18 }}>Itens ({rules.rules.length})</h2>
        {rules.rules.map((r, i) => (
          <div key={i} style={{ borderTop: "1px solid #30363d", paddingTop: 10, marginTop: 10 }}>
            <div className={styles.field}><label className={styles.label}>Título {i + 1}</label><input className={styles.input} value={r.title} onChange={(e) => updateRule(i, "title", e.target.value)} /></div>
            <div className={styles.field}><label className={styles.label}>Texto {i + 1}</label><textarea className={styles.input} rows={2} value={r.text} onChange={(e) => updateRule(i, "text", e.target.value)} /></div>
            <button className={ui.buttonSecondary} onClick={() => setRules({ ...rules, rules: rules.rules.filter((_, idx) => idx !== i) })}>Remover</button>
          </div>
        ))}
        <button className={ui.buttonSecondary} style={{ marginTop: 12 }} onClick={() => setRules({ ...rules, rules: [...rules.rules, { title: "Nova regra", text: "Descreva a regra." }] })}>+ Adicionar regra</button>
      </div>
    </div>
  );
}

export default function Page() {
  return <AuthGuard><RulesPage /></AuthGuard>;
}
