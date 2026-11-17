import type { Metadata } from "next";
import { Upload } from "@/components/upload";

export const metadata: Metadata = { title: "Nova análise" };

export default function UploadPage() { return <Upload />; }
