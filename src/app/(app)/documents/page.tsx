import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";
import { categoryLabel, formatSize, isViewable, kindLabel, printSummary } from "@/lib/documents";
import { deleteDocument, savePrintInstructions, uploadDocument } from "./actions";
import { PrintForm } from "./PrintForm";
import { UploadForm } from "./UploadForm";

export const dynamic = "force-dynamic";


export default async function DocumentsPage() {
  const user = await requireUser();
  // Never load the file bytes for the list.
  const select = { id: true, title: true, category: true, fileName: true, mimeType: true, size: true, createdAt: true, uploadedById: true, uploadedBy: { select: { name: true } }, copies: true, printColour: true, doubleSided: true, printNotes: true } as const;
  const mine = await db.document.findMany({ where: { settingId: user.settingId }, select, orderBy: [{ category: "asc" }, { title: "asc" }] });
  type Row = (typeof mine)[number];
  const canDelete = (d: Row) => user.role === "OWNER" || d.uploadedById === user.id;

  const table = (rows: Row[]) => (
    <ul className="mt-3 divide-y-2 divide-[#f3ebdf]">
      {rows.map((d) => (
        <li key={d.id} className="grid min-w-0 gap-3 py-4 md:grid-cols-[1fr_auto] md:items-start">
          <div className="min-w-0">
            <p className="break-words font-extrabold">{d.title}</p>
            <p className="text-sm text-gray-600">{categoryLabel(d.category)} · {kindLabel(d.mimeType)} · {formatSize(d.size)} · Added {formatDate(d.createdAt)}{d.uploadedBy ? ` by ${d.uploadedBy.name}` : ""}</p>
            <p className="mt-2 inline-block rounded-lg bg-sky-50 px-2 py-1 text-sm font-bold text-sky-950">🖨️ {printSummary(d)}</p>
            <details className="mt-1 text-sm">
              <summary className="cursor-pointer font-bold text-violet-800 underline">Change printing instructions<span className="sr-only"> for {d.title}</span></summary>
              <PrintForm id={d.id} action={savePrintInstructions.bind(null, d.id)} values={d} />
            </details>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isViewable(d.mimeType) && (
              <a className="btn-primary min-h-9 px-4" href={`/documents/${d.id}/file`} target="_blank" rel="noopener">
                Open to print<span className="sr-only"> {d.title} (opens in a new tab)</span>
              </a>
            )}
            <a className="btn-secondary min-h-9 px-4" href={`/documents/${d.id}/file?download=1`}>Download<span className="sr-only"> {d.title}</span></a>
            {canDelete(d) && (
              <form action={deleteDocument.bind(null, d.id)}>
                <SubmitButton className="btn-danger min-h-9 px-3">Delete<span className="sr-only"> {d.title}</span></SubmitButton>
              </form>
            )}
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-6">
      <PageTitle icon="🖨️">Print documents</PageTitle>

      <section className="card">
        <h2 className="text-lg font-extrabold">Upload a document</h2>
        <p className="mb-4 text-sm text-gray-700">Keep your policies, forms and certificates here, ready to print or download. Everyone in your setting can see them.</p>
        <UploadForm action={uploadDocument} />
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Your documents</h2>
        {mine.length === 0 ? <p className="mt-2 text-gray-700">No documents yet.</p> : table(mine)}
        <p className="mt-3 text-sm text-gray-600">Open to print opens the document in a new tab: use your browser&apos;s Print button there (or Ctrl+P, or ⌘P on a Mac).</p>
      </section>

    </div>
  );
}
