import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { removeLogo, resetColours, saveLogo, saveSettingDetails, saveTextSender } from "./actions";
import { DetailsForm } from "./DetailsForm";
import { senderName } from "@/lib/daily-text";
import { usesSenderName } from "@/lib/sms";
import { LogoForm } from "./LogoForm";

export const dynamic = "force-dynamic";

export default async function SettingPage() {
  const user = await requireOwner();
  const logo = await db.settingLogo.findUnique({ where: { settingId: user.settingId }, select: { updatedAt: true } });
  return (
    <div className="space-y-6">
      <PageTitle icon="⚙️">Settings</PageTitle>
      <section className="card" aria-labelledby="details-h">
        <h2 id="details-h" className="mb-3 text-lg font-extrabold">🏡 Your setting</h2>
        <DetailsForm action={saveSettingDetails} values={{ name: user.setting.name, address: user.setting.address, phone: user.setting.phone, email: user.setting.email, ofstedNumber: user.setting.ofstedNumber ?? "" }} />
      </section>
      <section className="card" aria-labelledby="logo-h">
        <h2 id="logo-h" className="mb-1 text-lg font-extrabold">🎨 Logo and colours</h2>
        <p className="mb-4 text-gray-700">Add your setting&apos;s logo. It appears at the top of every page, and OMG matches the colours of the buttons and links to it.</p>
        {logo && (
          <div className="mb-5 flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/logo?v=${logo.updatedAt.getTime()}`} alt="Your current logo" className="max-h-24 max-w-60 rounded-xl border-2 border-gray-200 bg-white object-contain p-2" />
            <form action={removeLogo}><SubmitButton className="btn-danger">Remove logo</SubmitButton></form>
          </div>
        )}
        <LogoForm action={saveLogo} colour={user.setting.brandColor} />
        {user.setting.brandColor && (
          <form action={resetColours} className="mt-4"><SubmitButton className="btn-secondary">Go back to OMG&apos;s colours</SubmitButton></form>
        )}
      </section>
      {user.setting.textAddon && (
        <section className="card">
          <h2 className="text-lg font-extrabold">💬 Daily texts to parents</h2>
          {usesSenderName() ? (
            <p className="mt-1 text-sm text-gray-700">Texts currently show as coming from <strong>{senderName(user.setting.textSender, user.setting.name)}</strong>. Every text ends with your setting&apos;s phone number, <strong>{user.setting.phone}</strong>, and asks parents not to reply.</p>
          ) : (
            <p className="mt-1 text-sm text-gray-700">Texts come from a UK number chosen by OMG&apos;s text service, so they aren&apos;t linked to anyone&apos;s personal phone. The first line names your setting, and every text ends with your phone number, <strong>{user.setting.phone}</strong>, and asks parents not to reply (replies don&apos;t reach you).</p>
          )}
          {usesSenderName() && <form action={saveTextSender} className="mt-3 flex flex-wrap items-end gap-2">
            <div>
              <label className="label" htmlFor="textSender">Texts come from</label>
              <p id="ts-hint" className="mb-1 text-sm text-gray-600">3 to 11 letters or numbers, no spaces. Leave blank to use your setting&apos;s name.</p>
              <input className="input w-56" id="textSender" name="textSender" maxLength={11} pattern="[A-Za-z0-9]{0,11}" defaultValue={user.setting.textSender} aria-describedby="ts-hint" />
            </div>
            <button className="btn-primary" type="submit">Save</button>
          </form>}
          <p className="mt-2 text-sm text-gray-600">Change the phone number under &quot;Your setting&quot; above.</p>
        </section>
      )}
    </div>
  );
}
