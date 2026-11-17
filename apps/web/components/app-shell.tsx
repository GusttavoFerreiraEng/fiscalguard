"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, FilePlus2, LayoutDashboard, PanelTop, ShieldCheck, ChartNoAxesColumn } from "lucide-react";
import type { ReactNode } from "react";

const nav = [
  { label: "Painel", href: "/", Icon: LayoutDashboard },
  { label: "Nova análise", href: "/analises/nova", Icon: FilePlus2 },
  { label: "Histórico", href: "/analises", Icon: ClipboardList },
  { label: "Relatórios", href: "/relatorios", Icon: ChartNoAxesColumn },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const section = nav.find(item => item.href === pathname) ??
    nav.find(item => item.href !== "/" && pathname.startsWith(`${item.href}/`));

  return (
    <div className="app-shell">
      <a className="skip-link" href="#conteudo">Ir para o conteúdo</a>
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark"><ShieldCheck size={20} aria-hidden /></span>
          FiscalGuard
        </Link>
        <nav aria-label="Navegação principal">
          {nav.map(({ label, href, Icon }) => (
            <Link key={href} href={href} className="nav-link" aria-current={
              href === pathname ? "page" : href === section?.href ? "location" : undefined
            }>
              <Icon size={17} aria-hidden />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="app-body">
        <header className="app-header">
          <PanelTop aria-hidden size={17} />
          <span>{section?.label ?? "FiscalGuard"}</span>
        </header>
        <main className="content" id="conteudo" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
