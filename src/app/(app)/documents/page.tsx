import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";
import { isSupportTeam } from "@/lib/support";
import { categoryLabel, formatSize, isViewable, kindLabel } from "@/lib/documents";
import { deleteDocument, uploadDocument } from "./actions";
import { UploadForm } from "./UploadForm";

export const dynamic = "force-dynamic";

type Row = { id: string; title: string; category: Parameters<typeof categoryLabel>[0]; fileName: string; mimeType: string; size: number; createdAt: Date; uploadedById: string | null; uploadedBy: { name: string } | null };

export default async function DocumentsPage() {
  const user = await requireUser();
  const team = isSupportTeam(user.email);
  // Never load the file bytes for the list.
  const select = { id: true, title: true, category: true, fileName: true, mimeType: true, size: true, createdAt: true, uploadedById: true, uploadedBy: { select: { name: true } } } as const;
  const [mine, shared] = await Promise.all([
    db.document.findMany({ where: { settingId: user.settingId }, select, orderBy: [{ category: "asc" }, { title: "asc" }] }),
    db.document.findMany({ where: { settingId: null }, select, orderBy: [{ category: "asc" }, { title: "asc" }] }),
  ]);

  const table = (rows: Row[], canDelete: (r: Row) => boolean) => (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-amber-50"><tr><th className="th">Document</th><th className="th">Type</th><th className="th">Added</th><th className="th"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody className="divide-y divide-[#f3ebdf]">
          {rows.map((d) => (
            <tr key={d.id}>
              <td className="td">
                <p className="break-words font-bold">{d.title}</p>
                <p className="text-sm text-gray-600">{kindLabel(d.mimeType)} · {formatSize(d.size)}</p>
              </td>
              <td className="td">{categoryLabel(d.category)}</td>
              <td className="td whitespace-nowrap text-sm">{formatDate(d.createdAt)}{d.uploadedBy ? <><br /><span className="text-gray-600">{d.uploadedBy.name}</span></> : null}</td>
              <td className="td">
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
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageTitle icon="🖨️">Print documents</PageTitle>

      <section className="card">
        <h2 className="text-lg font-extrabold">Upload a document</h2>
        <p className="mb-4 text-sm text-gray-700">Keep your policies, forms and certificates here, ready to print or download. Everyone in your setting can see them.</p>
        <UploadForm action={uploadDocument} canShareWithAll={team} />
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">Your setting&apos;s documents</h2>
        {mine.length === 0 ? <p className="mt-2 text-gray-700">No documents yet.</p> : table(mine, (d) => user.role === "OWNER" || d.uploadedById === user.id)}
        <p className="mt-3 text-sm text-gray-600">Open to print opens the document in a new tab: use your browser&apos;s Print button there (or Ctrl+P, or ⌘P on a Mac).</p>
      </section>

      <section className="card">
        <h2 className="text-lg font-extrabold">From OMG</h2>
        <p className="text-sm text-gray-700">Templates and guidance from the OMG team.</p>
        {shared.length === 0 ? <p className="mt-2 text-gray-700">Nothing shared yet.</p> : table(shared, () => team)}
      </section>
    </div>
  );
}
