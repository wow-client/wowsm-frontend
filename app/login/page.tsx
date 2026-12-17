"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, setToken } from "@/lib/api";
import type { ServerRules } from "@/lib/types";
import styles from "./login.module.scss";

const ACCEPT_KEY = "wowsm_rules_accepted";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [rules, setRules] = useState<ServerRules | null>(null);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    api.rules()
      .then((r) => {
        setRules(r);
        if (!r.requireAcceptance) setAccepted(true);
        else setAccepted(window.localStorage.getItem(ACCEPT_KEY) === r.version);
      })
      .catch(() => setRules(null));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (rules?.requireAcceptance && !accepted) {
      setError("Você precisa aceitar as regras do servidor.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.login(username, password);
      setToken(res.token);
      if (rules) window.localStorage.setItem(ACCEPT_KEY, rules.version);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <form className={styles.card} onSubmit={submit}>
        <h1 className={styles.title}>WOWSM</h1>
        <p className={styles.subtitle}>Acesse o painel de administração do servidor</p>

        <div className={styles.field}>
          <label className={styles.label}>Usuário</label>
          <input className={styles.input} value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Senha</label>
          <input
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha do painel"
            required
          />
        </div>

        {rules && (
          <div className={styles.rules}>
            <div className={styles.rulesTitle}>{rules.title} (v{rules.version})</div>
            {rules.intro && <p className={styles.rulesIntro}>{rules.intro}</p>}
            <ol className={styles.rulesList}>
              {rules.rules.map((r, i) => (
                <li key={i}><strong>{r.title}:</strong> {r.text}</li>
              ))}
            </ol>
            {rules.requireAcceptance && (
              <label className={styles.accept}>
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                Li e aceito as regras do servidor
              </label>
            )}
          </div>
        )}

        <button className={styles.button} type="submit" disabled={loading}>
          {loading ? "Entrando..." : "Entrar"}
        </button>
        {error && <p className={styles.error}>{error}</p>}
      </form>
    </div>
  );
}
