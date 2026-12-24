import { PageTitle } from "@/components/PageTitle";
import { SubmitButton } from "@/components/SubmitButton";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { removeLogo, resetColours, saveLogo } from "./actions";
import { LogoForm } from "./LogoForm";

export const dynamic = "force-dynamic";

export default async function SettingPage() {
  const user = await requireOwner();
  const logo = await db.settingLogo.findUnique({ where: { settingId: user.settingId }, select: { updatedAt: true } });
  return (
    <div className="space-y-6">
      <PageTitle icon="🎨">Logo and colours</PageTitle>
      <section className="card">
        <p className="mb-4 text-gray-700">Add your setting&apos;s logo. It appears at the top of every page, and OMG matches the colours of the buttons and links to it.</p>
        {logo && (
          <div className="mb-5 flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/logo?v=${logo.updatedAt.getTime()}`} alt="Your current logo" className="max-h-24 max-w-60 rounded-xl border-2 border-[#f0e6d6] bg-white object-contain p-2" />
            <form action={removeLogo}><SubmitButton className="btn-danger">Remove logo</SubmitButton></form>
          </div>
        )}
        <LogoForm action={saveLogo} colour={user.setting.brandColor} />
        {user.setting.brandColor && (
          <form action={resetColours} className="mt-4"><SubmitButton className="btn-secondary">Go back to OMG&apos;s colours</SubmitButton></form>
        )}
      </section>
    </div>
  );
}
