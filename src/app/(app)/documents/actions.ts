"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isSupportTeam } from "@/lib/support";
import { MAX_DOCUMENT_BYTES, cleanFileName, detectFileKind, parseCategory, parsePrintInstructions } from "@/lib/documents";

export type FormState = { error?: string; uploaded?: number };

export async function uploadDocument(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
  if (file.size > MAX_DOCUMENT_BYTES) return { error: "That file is over 10 MB. Please upload a smaller file." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const fileName = cleanFileName(file.name);
  const kind = detectFileKind(bytes, fileName);
  if (!kind) return { error: "Please upload a PDF, a photo (JPG or PNG), or a Word or Excel file." };
  const title = String(formData.get("title") ?? "").trim() || fileName.replace(/\.[^.]+$/, "");
  if (title.length > 150) return { error: "Keep the title under 150 characters." };
  const print = parsePrintInstructions(formData);
  if ("error" in print) return { error: print.error };
  await db.document.create({
    data: {
      ...print.data,
      settingId: user.settingId,
      title,
      category: parseCategory(formData.get("category")),
      fileName,
      mimeType: kind.mime,
      size: bytes.length,
      data: Buffer.from(bytes),
      uploadedById: user.id,
    },
  });
  revalidatePath("/documents");
  return { uploaded: Date.now() };
}

// The childminder or whoever uploaded it can delete a setting document; only the OMG team can delete shared ones.
export async function deleteDocument(id: string) {
  const user = await requireUser();
  const doc = await db.document.findUnique({ where: { id }, select: { settingId: true, uploadedById: true } });
  if (!doc) return;
  const allowed = doc.settingId === null
    ? isSupportTeam(user.email)
    : doc.settingId === user.settingId && (user.role === "OWNER" || doc.uploadedById === user.id);
  if (!allowed) return;
  await db.document.delete({ where: { id } });
  revalidatePath("/documents");
}

// Printing instructions for a document in this setting; anyone in the setting can change them.
export async function savePrintInstructions(id: string, _: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const print = parsePrintInstructions(formData);
  if ("error" in print) return { error: print.error };
  const { count } = await db.document.updateMany({ where: { id, settingId: user.settingId }, data: print.data });
  if (!count) return { error: "Document not found." };
  revalidatePath("/documents");
  return { uploaded: Date.now() };
}
