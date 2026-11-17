import Link from "next/link";
import { PageHeader } from "@/components/common";

export default function NotFound() {
  return <PageHeader title="Página não encontrada" description="Confira o endereço ou volte ao painel."
    action={<Link className="button secondary" href="/">Voltar ao painel</Link>} />;
}
