import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { localDay } from "@/lib/time";
import { ageInMonths } from "@/lib/eyfs";
import { createProgressCheck } from "../../../actions";
import { CheckForm } from "./CheckForm";

export default async function NewCheckPage({ params }: { params: Promise<{ childId: string }> }) {
  const { childId } = await params;
  const user = await requireUser();
  const child = await db.child.findFirst({ where: { id: childId, settingId: user.settingId } });
  if (!child) notFound();
  return (
    <div className="card max-w-3xl">
      <Link className="text-violet-800 underline" href={`/development/${child.id}`}>← {child.firstName}&apos;s development</Link>
      <h1 className="mt-3 text-2xl font-extrabold">Progress check at age two — {child.firstName} {child.lastName}</h1>
      <p className="mb-6 mt-1 text-sm text-gray-700">
        {ageInMonths(child.dateOfBirth)} months old. A short written summary of the child&apos;s development in the three prime areas, to share with parents.
      </p>
      <CheckForm action={createProgressCheck.bind(null, child.id)} today={localDay()} />
    </div>
  );
}
