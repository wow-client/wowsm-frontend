import type { Metadata } from "next";
import "./globals.scss";

export const metadata: Metadata = {
  title: "WOWSM — WoW Server Manager",
  description: "Interface de configuração do servidor AzerothCore",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
