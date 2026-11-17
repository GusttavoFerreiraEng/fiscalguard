import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState, PageHeader } from "@/components/common";
import { Reports } from "@/components/reports";

export const metadata: Metadata = { title: "Relatórios" };

export default function ReportsPage() {
  return <Suspense fallback={<><PageHeader title="Relatórios" /><LoadingState /></>}><Reports /></Suspense>;
}
