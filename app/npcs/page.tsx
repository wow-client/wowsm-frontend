"use client";

import { useCallback, useEffect, useState } from "react";
import AuthGuard from "@/components/AuthGuard";
import { api, ApiError } from "@/lib/api";
import type { Npc } from "@/lib/types";
import ui from "@/styles/ui.module.scss";
import styles from "./npcs.module.scss";

function NpcsPage() {
  const [npcs, setNpcs] = useState<Npc[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Npc | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api.npcs(search).then(setNpcs).catch((e) => setError(e.message));
  }, [search]);

  useEffect(() => { load(); }, [load]);

  function open(npc: Npc) {
    setSelected(npc);
    setForm({
      minLevel: String(npc.minLevel),
      maxLevel: String(npc.maxLevel),
      faction: String(npc.faction),
      rank: String(npc.rank),
      healthModifier: String(npc.healthModifier),
      damageModifier: String(npc.damageModifier),
      experienceModifier: String(npc.experienceModifier),
      npcFlag: String(npc.npcFlag),
      aiName: npc.aiName ?? "",
      scriptName: npc.scriptName ?? "",
    });
    setError("");
  }

  async function save() {
    if (!selected) return;
    setError("");
    try {
      await api.updateNpc(selected.entry, {
        minLevel: Number(form.minLevel),
        maxLevel: Number(form.maxLevel),
        faction: Number(form.faction),
        rank: Number(form.rank),
        healthModifier: Number(form.healthModifier),
        damageModifier: Number(form.damageModifier),
        experienceModifier: Number(form.experienceModifier),
        npcFlag: Number(form.npcFlag),
        aiName: form.aiName,
        scriptName: form.scriptName,
      });
      setMessage(`NPC ${selected.entry} atualizado.`);
      setSelected(null);
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha ao salvar NPC");
    }
  }

  return (
    <div>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>Gerenciamento de NPCs</h1>
          <p className={ui.pageSubtitle}>Ajustes em creature_template (acore_world)</p>
        </div>
      </div>

      {message && <div className={ui.toast}>{message}</div>}
      {error && <div className={ui.error}>{error}</div>}

      <div className={styles.toolbar}>
        <input
          className={ui.input}
          placeholder="Buscar por entry ou nome"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") load(); }}
        />
        <button className={ui.buttonSecondary} onClick={load}>Buscar</button>
      </div>

      <div className={ui.card} style={{ overflowX: "auto" }}>
        <table className={ui.table}>
          <thead>
            <tr><th>Entry</th><th>Nome</th><th>Level</th><th>Rank</th><th>HP</th><th>Dano</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {npcs.map((n) => (
              <tr key={n.entry}>
                <td>{n.entry}</td>
                <td><strong>{n.name}</strong>{n.subname ? <span className={ui.muted}> &lt;{n.subname}&gt;</span> : null}</td>
                <td>{n.minLevel}-{n.maxLevel}</td>
                <td>{n.rank}</td>
                <td>{n.healthModifier}x</td>
                <td>{n.damageModifier}x</td>
                <td><button className={ui.buttonSecondary} onClick={() => open(n)}>Editar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {npcs.length === 0 && <p className={ui.muted}>Nenhum NPC encontrado.</p>}
      </div>

      {selected && (
        <div className={styles.modalBackdrop} onClick={() => setSelected(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Editar NPC {selected.entry} — {selected.name}</h2>
            {[
              ["minLevel", "Level mínimo"],
              ["maxLevel", "Level máximo"],
              ["faction", "Faction"],
              ["rank", "Rank (0=normal, 1=elite, 2=rare elite, 3=boss)"],
              ["healthModifier", "Multiplicador de HP"],
              ["damageModifier", "Multiplicador de dano"],
              ["experienceModifier", "Multiplicador de XP"],
              ["npcFlag", "NPC flags"],
              ["aiName", "AIName"],
              ["scriptName", "ScriptName"],
            ].map(([key, label]) => (
              <div className={styles.field} key={key}>
                <label className={styles.label}>{label}</label>
                <input
                  className={styles.input}
                  value={form[key] ?? ""}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              </div>
            ))}
            {error && <div className={ui.error}>{error}</div>}
            <div className={styles.modalActions}>
              <button className={ui.buttonSecondary} onClick={() => setSelected(null)}>Cancelar</button>
              <button className={ui.button} onClick={save}>Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return <AuthGuard><NpcsPage /></AuthGuard>;
}
