"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import { api, ApiError } from "@/lib/api";
import type { ConfigDocument, ConfigPreset } from "@/lib/types";
import ui from "@/styles/ui.module.scss";
import styles from "./config.module.scss";

function ConfigEditor({ type }: { type: string }) {
  const [doc, setDoc] = useState<ConfigDocument | null>(null);
  const [presets, setPresets] = useState<ConfigPreset[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"form" | "raw">("form");
  const [raw, setRaw] = useState("");

  const applyDocument = useCallback((document: ConfigDocument) => {
    setDoc(document);
    setDraft(Object.fromEntries(document.entries.map((e) => [e.key, e.value ?? e.defaultValue ?? ""])));
  }, []);

  const load = useCallback(async () => {
    try {
      const [document, presetList] = await Promise.all([api.config(type), api.presets(type)]);
      applyDocument(document);
      setPresets(presetList);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha ao carregar configuração");
    }
  }, [type, applyDocument]);

  useEffect(() => {
    let active = true;
    Promise.all([api.config(type), api.presets(type)])
      .then(([document, presetList]) => {
        if (!active) return;
        applyDocument(document);
        setPresets(presetList);
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(e instanceof ApiError ? e.message : "Falha ao carregar configuração");
      });
    return () => {
      active = false;
    };
  }, [type, applyDocument]);

  const changedKeys = useMemo(
    () => Object.keys(draft).filter((k) => {
      const entry = doc?.entries.find((e) => e.key === k);
      return entry && (entry.value ?? entry.defaultValue ?? "") !== draft[k];
    }),
    [draft, doc],
  );

  async function save() {
    if (!changedKeys.length) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const changes = changedKeys.map((key) => ({ key, value: draft[key] }));
      const updated = await api.saveConfig(type, changes);
      setDoc(updated);
      setDraft(Object.fromEntries(updated.entries.map((e) => [e.key, e.value ?? e.defaultValue ?? ""])));
      setMessage(`${changes.length} configuração(ões) salva(s) com sucesso.`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha ao salvar");
    } finally {
      setSaving(false);
    }
  }

  async function applyPreset(preset: ConfigPreset) {
    if (!window.confirm(`Aplicar preset "${preset.name}"? Suas alterações pendentes serão sobrescritas.`)) return;
    setSaving(true);
    try {
      const updated = await api.applyPreset(type, preset.id);
      setDoc(updated);
      setDraft(Object.fromEntries(updated.entries.map((e) => [e.key, e.value ?? e.defaultValue ?? ""])));
      setMessage(`Preset "${preset.name}" aplicado.`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha ao aplicar preset");
    } finally {
      setSaving(false);
    }
  }

  async function loadRaw() {
    try {
      const res = await api.rawConfig(type);
      setRaw(res.content);
      setTab("raw");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha ao ler arquivo");
    }
  }

  async function saveRaw() {
    setSaving(true);
    try {
      await api.saveRawConfig(type, raw);
      setMessage("Arquivo salvo com backup (.bak).");
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Falha ao salvar arquivo");
    } finally {
      setSaving(false);
    }
  }

  const entries = doc?.entries.filter((e) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return e.key.toLowerCase().includes(q) || e.label.toLowerCase().includes(q) || e.description.toLowerCase().includes(q);
  }) ?? [];

  return (
    <div>
      <div className={ui.pageHeader}>
        <div>
          <h1 className={ui.pageTitle}>Configuração: {type === "world" ? "Worldserver" : "Authserver"}</h1>
          <p className={ui.pageSubtitle}>{doc?.path ?? "Carregando..."}</p>
        </div>
      </div>

      {message && <div className={ui.toast}>{message}</div>}
      {error && <div className={ui.error}>{error}</div>}

      <div className={styles.tabs}>
        <button className={tab === "form" ? styles.tabActive : styles.tab} onClick={() => setTab("form")}>Editor por categoria</button>
        <button className={tab === "raw" ? styles.tabActive : styles.tab} onClick={loadRaw}>Arquivo bruto (.conf)</button>
      </div>

      {tab === "form" && doc && (
        <>
          <div className={styles.toolbar}>
            <input
              className={styles.search}
              placeholder="Buscar configuração (ex: Rate.XP, Drop, GM...)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className={ui.button} onClick={save} disabled={saving || changedKeys.length === 0}>
              Salvar alterações {changedKeys.length > 0 ? `(${changedKeys.length})` : ""}
            </button>
            <button className={ui.buttonSecondary} onClick={load} disabled={saving}>Recarregar</button>
          </div>

          {presets.length > 0 && (
            <div className={ui.card} style={{ marginBottom: 16 }}>
              <h2 className={ui.cardTitle}>Presets rápidos</h2>
              <div className={styles.toolbar}>
                {presets.map((p) => (
                  <button key={p.id} className={ui.buttonSecondary} onClick={() => applyPreset(p)} disabled={saving} title={p.description}>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {doc.categories.map((cat) => {
            const catEntries = entries.filter((e) => e.category === cat.id);
            if (!catEntries.length) return null;
            return (
              <section className={styles.category} key={cat.id}>
                <div className={styles.categoryHeader}>
                  <span className={styles.categoryName}>{cat.name}</span>
                  <span className={styles.categoryDesc}>{cat.description}</span>
                </div>
                <div className={styles.rows}>
                  {catEntries.map((entry) => (
                    <div className={styles.row} key={entry.key}>
                      <div>
                        <div className={styles.label}>{entry.label}</div>
                        <div className={styles.key}>{entry.key}</div>
                        <div className={styles.description}>{entry.description}</div>
                      </div>
                      {entry.type === "BOOL" ? (
                        <select
                          className={`${styles.valueInput} ${changedKeys.includes(entry.key) ? styles.changed : ""}`}
                          value={draft[entry.key] ?? "0"}
                          onChange={(e) => setDraft((p) => ({ ...p, [entry.key]: e.target.value }))}
                        >
                          <option value="1">Sim / Habilitado</option>
                          <option value="0">Não / Desabilitado</option>
                        </select>
                      ) : (
                        <input
                          className={`${styles.valueInput} ${changedKeys.includes(entry.key) ? styles.changed : ""}`}
                          type={entry.type === "STRING" ? "text" : "number"}
                          step={entry.type === "FLOAT" ? "any" : "1"}
                          min={entry.min ?? undefined}
                          max={entry.max ?? undefined}
                          value={draft[entry.key] ?? ""}
                          onChange={(e) => setDraft((p) => ({ ...p, [entry.key]: e.target.value }))}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </>
      )}

      {tab === "raw" && (
        <div className={ui.card}>
          <textarea className={styles.raw} value={raw} onChange={(e) => setRaw(e.target.value)} spellCheck={false} />
          <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
            <button className={ui.button} onClick={saveRaw} disabled={saving}>Salvar arquivo (com backup)</button>
            <button className={ui.buttonSecondary} onClick={loadRaw}>Recarregar</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  const params = useParams();
  const type = String(params.type ?? "world").toLowerCase();
  return <AuthGuard><ConfigEditor type={type} /></AuthGuard>;
}
