import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnalysisDetails } from "@/components/analysis-details";

export const metadata: Metadata = { title: "Detalhe da análise" };

export default async function AnalysisDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <AnalysisDetails id={id} />;
}
