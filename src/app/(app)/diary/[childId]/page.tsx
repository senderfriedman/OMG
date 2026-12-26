import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { SubmitButton } from "@/components/SubmitButton";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { dayToDate, formatDay, formatTime, localDay, minutesBetween } from "@/lib/time";
import { AMOUNT_LABEL, MEALS, mealLabel } from "@/lib/diary";
import { durationText, ukMobile } from "@/lib/daily-text";
import { dailyTextFor } from "@/lib/daily-text-send";
import { addBottle, addMeal, deleteBottle, deleteMeal, deleteSleep, endSleep, resendDailyText, saveNote, startSleep } from "../actions";
import { BottleForm, NoteForm, OtherMeal, QuickMeal, SleepForm } from "./DiaryForms";

export const dynamic = "force-dynamic";

const STATUS = { SENT: ["Sent", "bg-lime-100 text-lime-900"], FAILED: ["Failed", "bg-red-100 text-red-900"], NOT_SENT: ["Not sent", "bg-amber-100 text-amber-900"] } as const;

export default async function DiaryPage({ params }: { params: Promise<{ childId: string }> }) {
  const user = await requireUser();
  const { childId } = await params;
  const today = localDay();
  const day = dayToDate(today);
  const child = await db.child.findFirst({
    where: { id: childId, settingId: user.settingId },
    include: {
      photo: { select: { updatedAt: true } },
      diaryMeals: { where: { day }, orderBy: { createdAt: "asc" } },
      diarySleeps: { where: { day }, orderBy: { startAt: "asc" } },
      diaryBottles: { where: { day }, orderBy: { at: "asc" } },
      diaryNotes: { where: { day } },
      dailyTexts: { where: { day }, orderBy: { createdAt: "desc" } },
      contacts: { where: { dailyText: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  if (!child) notFound();
  const menu = await db.menuDay.findUnique({ where: { settingId_day: { settingId: user.settingId, day } } });
  const planned = MEALS.flatMap((m) => (menu?.[m.menuField] ? [{ ...m, food: menu[m.menuField] }] : []));
  const asleep = child.diarySleeps.find((s) => !s.endAt);
  const name = `${child.firstName} ${child.lastName}`;
  const text = user.setting.textAddon ? await dailyTextFor(user.settingId, child.id, day) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 text-2xl font-extrabold sm:text-3xl"><Avatar id={child.id} name={name} photo={child.photo} />{child.firstName}&apos;s day</h1>
        <p className="text-gray-700">{formatDay(today)}</p>
      </div>
      <div className="flex flex-wrap gap-2"><Link className="btn-secondary" href="/register">Back to the register</Link><Link className="btn-secondary" href={`/children/${child.id}`}>{child.firstName}&apos;s record</Link></div>
      {child.allergies && <p className="rounded-xl border-2 border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-900">⚠️ Allergies: {child.allergies}</p>}

      <section className="card" aria-labelledby="meals-h">
        <h2 id="meals-h" className="text-lg font-extrabold">🍽️ What {child.firstName} ate</h2>
        {planned.length > 0 ? (
          <div className="divide-y divide-[#f3ebdf]">
            {planned.map((m) => (
              <QuickMeal key={m.value} action={addMeal.bind(null, child.id)} meal={m.value} mealLabel={m.label} food={m.food}
                current={child.diaryMeals.find((r) => r.meal === m.value && r.food === m.food)?.amount} />
            ))}
          </div>
        ) : (
          <p className="mt-1 text-sm text-gray-700">Nothing on today&apos;s <Link className="text-violet-800 underline" href="/menu">menu</Link> yet. Add food below, or fill in the menu to get quick buttons here.</p>
        )}
        <h3 className="mt-4 mb-2 font-extrabold">Something else</h3>
        <OtherMeal action={addMeal.bind(null, child.id)} meals={MEALS} />
        {child.diaryMeals.length > 0 && (
          <>
            <h3 className="mt-5 font-extrabold">Recorded today</h3>
            <ul className="divide-y divide-[#f3ebdf]">
              {child.diaryMeals.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="min-w-0 flex-1 break-words"><strong>{mealLabel(m.meal)}:</strong> {m.food} · <strong>{AMOUNT_LABEL[m.amount]}</strong> <span className="text-sm text-gray-600">({m.recordedBy})</span></span>
                  <form action={deleteMeal.bind(null, child.id, m.id)}><SubmitButton className="btn-secondary min-h-9 px-3">Remove<span className="sr-only"> {m.food}</span></SubmitButton></form>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="card" aria-labelledby="bottle-h">
        <h2 id="bottle-h" className="text-lg font-extrabold">🍼 Bottles</h2>
        <div className="mt-2"><BottleForm action={addBottle.bind(null, child.id)} /></div>
        {child.diaryBottles.length > 0 && (
          <ul className="mt-4 divide-y divide-[#f3ebdf]">
            {child.diaryBottles.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{formatTime(b.at)} · <strong>{b.ml} ml</strong> <span className="text-sm text-gray-600">({b.recordedBy})</span></span>
                <form action={deleteBottle.bind(null, child.id, b.id)}><SubmitButton className="btn-secondary min-h-9 px-3">Remove<span className="sr-only"> bottle at {formatTime(b.at)}</span></SubmitButton></form>
              </li>
            ))}
            <li className="py-2 text-sm font-bold">Total today: {child.diaryBottles.reduce((n, b) => n + b.ml, 0)} ml</li>
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="sleep-h">
        <h2 id="sleep-h" className="text-lg font-extrabold">😴 Sleep</h2>
        {asleep ? (
          <div className="mt-2 space-y-2">
            <p role="status" className="rounded-xl bg-sky-50 px-3 py-2 font-bold text-sky-950">Asleep since {formatTime(asleep.startAt)}</p>
            <SleepForm action={endSleep.bind(null, child.id, asleep.id)} label="Woke up" id="wake-time" />
          </div>
        ) : (
          <div className="mt-2"><SleepForm action={startSleep.bind(null, child.id)} label="Fell asleep" id="sleep-time" /></div>
        )}
        {child.diarySleeps.length > 0 && (
          <ul className="mt-4 divide-y divide-[#f3ebdf]">
            {child.diarySleeps.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{formatTime(s.startAt)} – {s.endAt ? <>{formatTime(s.endAt)} <strong>({durationText(minutesBetween(s.startAt, s.endAt))})</strong></> : "still asleep"}</span>
                <form action={deleteSleep.bind(null, child.id, s.id)}><SubmitButton className="btn-secondary min-h-9 px-3">Remove<span className="sr-only"> nap from {formatTime(s.startAt)}</span></SubmitButton></form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="notes-h">
        <h2 id="notes-h" className="mb-2 text-lg font-extrabold">📝 Notes</h2>
        <NoteForm action={saveNote.bind(null, child.id)} value={child.diaryNotes[0]?.text ?? ""} />
      </section>

      {text && (
        <section className="card" aria-labelledby="text-h">
          <h2 id="text-h" className="text-lg font-extrabold">💬 Text to parents</h2>
          <p className="mt-1 text-sm text-gray-700">Sent automatically when {child.firstName} is signed out. Accidents recorded today are included.</p>
          {child.contacts.length === 0 ? (
            <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">No one is set to get this text. Turn it on for a parent on <Link className="underline" href={`/children/${child.id}`}>{child.firstName}&apos;s record</Link>.</p>
          ) : (
            <p className="mt-2 text-sm">Goes to: {child.contacts.map((c) => `${c.name}${ukMobile(c.phone) ? "" : " (not a UK mobile, can't text)"}`).join(", ")}</p>
          )}
          <h3 className="mt-3 text-sm font-extrabold">What it will say</h3>
          <pre className="mt-1 whitespace-pre-wrap break-words rounded-2xl bg-[#f7f2ea] p-3 font-sans text-sm">{text.body}</pre>
          {child.dailyTexts.length > 0 && (
            <>
              <h3 className="mt-4 text-sm font-extrabold">Sent today</h3>
              <ul className="divide-y divide-[#f3ebdf] text-sm">
                {child.dailyTexts.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className={`pill ${STATUS[t.status][1]}`}>{STATUS[t.status][0]}</span>
                    <span>{formatTime(t.createdAt)} to {t.toName}</span>
                    {t.error && <span className="text-red-900">{t.error}</span>}
                  </li>
                ))}
              </ul>
              <form action={resendDailyText.bind(null, child.id)} className="mt-3"><SubmitButton className="btn-secondary">Send again now</SubmitButton></form>
            </>
          )}
        </section>
      )}
    </div>
  );
}
