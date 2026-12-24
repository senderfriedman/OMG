"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MAX_IMAGE_BYTES, detectImage } from "@/lib/images";

export type PhotoState = { error?: string; saved?: number };

export async function saveChildPhoto(childId: string, _: PhotoState, formData: FormData): Promise<PhotoState> {
  const user = await requireUser();
  const child = await db.child.findFirst({ where: { id: childId, settingId: user.settingId }, select: { id: true } });
  if (!child) return { error: "Child not found." };
  if (formData.get("consent") !== "on") return { error: "Please confirm a parent or carer has agreed to you keeping this photo." };
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "That photo is over 5 MB. Please choose a smaller one." };
  const data = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectImage(data);
  if (!mimeType) return { error: "Please choose a JPG, PNG or WebP photo." };
  await db.childPhoto.upsert({
    where: { childId },
    create: { childId, data: Buffer.from(data), mimeType, consentConfirmed: true, addedByName: user.name },
    update: { data: Buffer.from(data), mimeType, consentConfirmed: true, addedByName: user.name },
  });
  revalidatePath("/", "layout");
  return { saved: Date.now() };
}

export async function removeChildPhoto(childId: string) {
  const user = await requireUser();
  await db.childPhoto.deleteMany({ where: { childId, child: { settingId: user.settingId } } });
  revalidatePath("/", "layout");
}
