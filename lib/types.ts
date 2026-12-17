export type ConfigValueType = "STRING" | "INT" | "FLOAT" | "BOOL";

export interface ConfigCategory {
  id: string;
  name: string;
  description: string;
}

export interface ConfigEntry {
  key: string;
  label: string;
  description: string;
  type: ConfigValueType;
  category: string;
  value: string | null;
  defaultValue: string | null;
  min: number | null;
  max: number | null;
  options: string[];
}

export interface ConfigDocument {
  type: "WORLD" | "AUTH";
  path: string;
  categories: ConfigCategory[];
  entries: ConfigEntry[];
}

export interface ConfigPreset {
  id: string;
  name: string;
  description: string;
  changes: { key: string; value: string }[];
}

export interface Account {
  id: number;
  username: string;
  email: string | null;
  joindate: string | null;
  lastIp: string | null;
  locked: boolean;
  expansion: number | null;
  gmLevel: number;
  banned: boolean;
  banReason: string | null;
}

export interface RuleItem {
  title: string;
  text: string;
}

export interface ServerRules {
  title: string;
  intro: string;
  version: string;
  rules: RuleItem[];
  requireAcceptance: boolean;
  updatedAt: string;
}

export interface Npc {
  entry: number;
  name: string;
  subname: string | null;
  minLevel: number;
  maxLevel: number;
  faction: number;
  rank: number;
  healthModifier: number;
  damageModifier: number;
  experienceModifier: number;
  npcFlag: number;
  aiName: string | null;
  scriptName: string | null;
}

export interface ServiceStatus {
  name: string;
  state: string;
  status: string;
  image?: string | null;
}

export interface DashboardSummary {
  serverName: string;
  worldPath: string;
  authPath: string;
  keyRates: Record<string, string | null>;
  services: ServiceStatus[];
}
