import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";
import { Avatar } from "@/components/Avatar";

function age(dob: Date) {
  const now = new Date();
  let months = (now.getUTCFullYear() - dob.getUTCFullYear()) * 12 + now.getUTCMonth() - dob.getUTCMonth();
  if (now.getUTCDate() < dob.getUTCDate()) months--;
  return months < 24 ? `${months} months` : `${Math.floor(months / 12)} years ${months % 12} months`;
}

export default async function ChildrenPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const user = await requireUser();
  const showLeft = (await searchParams).show === "all";
  const children = await db.child.findMany({
    where: { settingId: user.settingId, ...(showLeft ? {} : { leftDate: null }) },
    include: { photo: { select: { updatedAt: true } }, keyPerson: true, _count: { select: { contacts: true } } },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle icon="🧸">Child profiles</PageTitle>
        <div className="flex gap-2">
          <Link className="btn-secondary" href={showLeft ? "/children" : "/children?show=all"}>
            {showLeft ? "Hide children who have left" : "Show children who have left"}
          </Link>
          <Link className="btn-primary" href="/children/new">Add child</Link>
        </div>
      </div>
      {children.length === 0 ? (
        <p className="card text-gray-700">No children yet. Add a child to start using the register.</p>
      ) : (
        <div className="card overflow-x-auto p-0 sm:p-0">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-amber-50">
              <tr>
                <th className="th">Name</th><th className="th">Date of birth</th><th className="th">Age</th>
                <th className="th">Key person</th><th className="th">Allergies</th><th className="th">Contacts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3ebdf]">
              {children.map((c) => (
                <tr key={c.id}>
                  <td className="td font-medium">
                    <span className="flex items-center gap-3"><Avatar size="sm" id={c.id} name={`${c.firstName} ${c.lastName}`} photo={c.photo} /><span>
                    <Link className="text-violet-800 underline" href={`/children/${c.id}`}>{c.firstName} {c.lastName}</Link>
                    {c.leftDate && <span className="ml-2 text-xs text-gray-600">(left {formatDate(c.leftDate)})</span>}
                    </span></span>
                  </td>
                  <td className="td">{formatDate(c.dateOfBirth)}</td>
                  <td className="td">{age(c.dateOfBirth)}</td>
                  <td className="td">{c.keyPerson?.name ?? <span className="text-amber-700">Not assigned</span>}</td>
                  <td className="td">{c.allergies ? <span className="pill bg-rose-100 text-rose-800">⚠️ {c.allergies}</span> : "None recorded"}</td>
                  <td className="td">{c._count.contacts === 0 ? <span className="text-amber-700">None — add contacts</span> : c._count.contacts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
