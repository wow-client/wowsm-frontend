"use client";

import { useCallback, useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import { api, ApiError } from "@/lib/api";
import type { Account } from "@/lib/types";
import ui from "@/styles/ui.module.scss";
import styles from "./accounts.module.scss";

type ModalMode = "create" | "password" | "gm" | "ban" | null;

function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<Account | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api.accounts(search).then(setAccounts).catch((e) => setError(e.message));
  }, [search]);

  useEffect(() => { load(); }, [load]);

  function open(mode: ModalMode, account?: Account) {
    setModal(mode);
    setSelected(account ?? null);
    setForm({});
    setError("");
  }

  async function submit() {
    setError("");
    try {
      if (modal === "create") {
        await api.createAccount({
          username: form.username,
          password: form.password,
          email: form.email || null,
          gmLevel: Number(form.gmLevel ?? 0),
          expansion: 2,
        });
        setMessage("Conta criada com sucesso.");
      } else if (modal === "password" && selected) {
        await api.changePassword(selected.id, form.password);
        setMessage("Senha alterada com sucesso.");
      } else if (modal === "gm" && selected) {
        await api.setGmLevel(selected.id, Number(form.gmLevel ?? 0));
        setMessage("GM level atualizado.");
      } else if (modal === "ban" && selected) {
        await api.banAccount(selected.id, form.reason || "Banido via WOWSM", Number(form.hours ?? 0));
        setMessage("Conta banida.");
      }
      setModal(null);
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha na operação");
    }
  }

  async function unban(account: Account) {
    try {
      await api.unbanAccount(account.id);
      setMessage("Conta desbanida.");
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha ao desbanir");
    }
  }

  return (
    <div>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>Gerenciamento de Contas</h1>
          <p className={ui.pageSubtitle}>Contas do servidor (acore_auth)</p>
        </div>
        <button className={ui.button} onClick={() => open("create")}>+ Nova conta</button>
      </div>

      {message && <div className={ui.toast}>{message}</div>}
      {error && <div className={ui.error}>{error}</div>}

      <div className={styles.toolbar}>
        <input
          className={ui.input}
          placeholder="Buscar por usuário ou e-mail"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") load(); }}
        />
        <button className={ui.buttonSecondary} onClick={load}>Buscar</button>
      </div>

      <div className={ui.card} style={{ overflowX: "auto" }}>
        <table className={ui.table}>
          <thead>
            <tr>
              <th>ID</th><th>Usuário</th><th>E-mail</th><th>GM</th><th>Status</th><th>Último IP</th><th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.id}>
                <td>{a.id}</td>
                <td><strong>{a.username}</strong></td>
                <td className={ui.muted}>{a.email ?? "-"}</td>
                <td>{a.gmLevel > 0 ? <span className={ui.badgeInfo}>GM {a.gmLevel}</span> : <span className={ui.badge}>Player</span>}</td>
                <td>
                  {a.banned
                    ? <span className={ui.badgeDanger}>Banido</span>
                    : <span className={ui.badgeSuccess}>Ativo</span>}
                </td>
                <td className={ui.muted}>{a.lastIp ?? "-"}</td>
                <td>
                  <div className={styles.actions}>
                    <button className={ui.buttonSecondary} onClick={() => open("password", a)}>Senha</button>
                    <button className={ui.buttonSecondary} onClick={() => open("gm", a)}>GM</button>
                    {a.banned ? (
                      <button className={ui.buttonSecondary} onClick={() => unban(a)}>Desbanir</button>
                    ) : (
                      <button className={ui.buttonDanger} onClick={() => open("ban", a)}>Banir</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {accounts.length === 0 && <p className={ui.muted}>Nenhuma conta encontrada.</p>}
      </div>

      {modal && (
        <div className={styles.modalBackdrop} onClick={() => setModal(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>
              {modal === "create" && "Nova conta"}
              {modal === "password" && `Alterar senha — ${selected?.username}`}
              {modal === "gm" && `GM level — ${selected?.username}`}
              {modal === "ban" && `Banir conta — ${selected?.username}`}
            </h2>

            {modal === "create" && (
              <>
                <div className={styles.field}><label className={styles.label}>Usuário</label><input className={styles.input} value={form.username ?? ""} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
                <div className={styles.field}><label className={styles.label}>Senha</label><input className={styles.input} type="password" value={form.password ?? ""} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
                <div className={styles.field}><label className={styles.label}>E-mail</label><input className={styles.input} value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className={styles.field}><label className={styles.label}>GM level (0 = player)</label><input className={styles.input} type="number" min="0" max="6" value={form.gmLevel ?? "0"} onChange={(e) => setForm({ ...form, gmLevel: e.target.value })} /></div>
              </>
            )}
            {modal === "password" && (
              <div className={styles.field}><label className={styles.label}>Nova senha</label><input className={styles.input} type="password" value={form.password ?? ""} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            )}
            {modal === "gm" && (
              <div className={styles.field}><label className={styles.label}>GM level (0-6)</label><input className={styles.input} type="number" min="0" max="6" value={form.gmLevel ?? String(selected?.gmLevel ?? 0)} onChange={(e) => setForm({ ...form, gmLevel: e.target.value })} /></div>
            )}
            {modal === "ban" && (
              <>
                <div className={styles.field}><label className={styles.label}>Motivo</label><input className={styles.input} value={form.reason ?? ""} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
                <div className={styles.field}><label className={styles.label}>Duração (horas, 0 = permanente)</label><input className={styles.input} type="number" min="0" value={form.hours ?? "0"} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></div>
              </>
            )}

            {error && <div className={ui.error}>{error}</div>}
            <div className={styles.modalActions}>
              <button className={ui.buttonSecondary} onClick={() => setModal(null)}>Cancelar</button>
              <button className={ui.button} onClick={submit}>Confirmar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return <AuthGuard><AccountsPage /></AuthGuard>;
}
