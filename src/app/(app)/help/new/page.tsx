import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { CaseForm } from "./CaseForm";
import { openCase } from "../actions";

export default async function NewCasePage() {
  await requireUser();
  return (
    <div className="card max-w-3xl">
      <Link className="text-violet-800 underline" href="/help">← Help and support</Link>
      <h1 className="mb-4 mt-3 text-2xl font-extrabold">Open a case</h1>
      <CaseForm action={openCase} />
    </div>
  );
}
