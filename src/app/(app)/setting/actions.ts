"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { MAX_IMAGE_BYTES, detectImage, isHexColor } from "@/lib/images";

export type LogoState = { error?: string; saved?: number };

export async function saveLogo(_: LogoState, formData: FormData): Promise<LogoState> {
  const user = await requireOwner();
  const file = formData.get("logo");
  const colour = String(formData.get("colour") ?? "").toLowerCase();
  const hasFile = file instanceof File && file.size > 0;
  if (!hasFile && !isHexColor(colour)) return { error: "Choose your logo." };
  if (hasFile) {
    if (file.size > MAX_IMAGE_BYTES) return { error: "That file is over 5 MB. Please choose a smaller one." };
    const data = new Uint8Array(await file.arrayBuffer());
    const mimeType = detectImage(data);
    if (!mimeType) return { error: "Please choose a PNG, JPG or WebP picture of your logo." };
    await db.settingLogo.upsert({
      where: { settingId: user.settingId },
      create: { settingId: user.settingId, data: Buffer.from(data), mimeType },
      update: { data: Buffer.from(data), mimeType },
    });
  }
  if (isHexColor(colour)) await db.setting.update({ where: { id: user.settingId }, data: { brandColor: colour } });
  revalidatePath("/", "layout");
  return { saved: Date.now() };
}

export async function removeLogo() {
  const user = await requireOwner();
  await db.settingLogo.deleteMany({ where: { settingId: user.settingId } });
  revalidatePath("/", "layout");
}

export async function resetColours() {
  const user = await requireOwner();
  await db.setting.update({ where: { id: user.settingId }, data: { brandColor: null } });
  revalidatePath("/", "layout");
}

export async function saveTextSender(formData: FormData) {
  const user = await requireOwner();
  const value = String(formData.get("textSender") ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 11);
  // The number parents are told to call, shown at the end of each text (blank keeps the current one).
  const phone = String(formData.get("phone") ?? "").replace(/[^0-9+() ]/g, "").trim().slice(0, 20);
  await db.setting.update({ where: { id: user.settingId }, data: { textSender: value, ...(phone.replace(/\D/g, "").length >= 10 ? { phone } : {}) } });
  revalidatePath("/setting");
}
