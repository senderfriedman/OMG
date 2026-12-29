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

export type DetailsState = { error?: string; saved?: number };

// The setting's name, address, phone number and Ofsted number.
export async function saveSettingDetails(_: DetailsState, formData: FormData): Promise<DetailsState> {
  const user = await requireOwner();
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const name = get("name"), address = get("address"), phone = get("phone"), ofstedNumber = get("ofstedNumber"), email = get("email").toLowerCase();
  if (!name || name.length > 100) return { error: "Enter your setting's name (up to 100 characters)." };
  if (!address || address.length > 300) return { error: "Enter your setting's address." };
  if (phone.replace(/\D/g, "").length < 10 || phone.length > 20 || /[^0-9+() ]/.test(phone)) return { error: "Enter a phone number with at least 10 digits." };
  if (ofstedNumber.length > 20) return { error: "The Ofsted number looks too long." };
  if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return { error: "Enter a valid email address for parents." };
  await db.setting.update({ where: { id: user.settingId }, data: { name, address, phone, email, ofstedNumber: ofstedNumber || null } });
  revalidatePath("/", "layout");
  return { saved: Date.now() };
}
