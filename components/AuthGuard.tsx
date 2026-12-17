"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/token";
import AppShell from "./AppShell";

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};
const getSnapshot = () => getToken();
const getServerSnapshot = () => null;

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!token) router.replace("/login");
  }, [token, router]);

  if (!token) return <div style={{ padding: 24, color: "#8b949e" }}>Carregando...</div>;
  return <AppShell>{children}</AppShell>;
}
