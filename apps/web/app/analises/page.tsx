import type { Metadata } from "next";
import { Suspense } from "react";
import { History } from "@/components/history";
import { LoadingState, PageHeader } from "@/components/common";

export const metadata: Metadata = { title: "Histórico de análises" };

export default function HistoryPage() {
  return <Suspense fallback={<><PageHeader title="Histórico de análises" /><LoadingState /></>}><History /></Suspense>;
}
