import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Painel | FiscalGuard", template: "%s | FiscalGuard" },
  description: "Análise e revisão de inconsistências em documentos fiscais.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body><AppShell>{children}</AppShell></body></html>;
}
