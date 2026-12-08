import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/time";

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
    include: { keyPerson: true, _count: { select: { contacts: true } } },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Children</h1>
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
            <thead className="bg-gray-50">
              <tr>
                <th className="th">Name</th><th className="th">Date of birth</th><th className="th">Age</th>
                <th className="th">Key person</th><th className="th">Allergies</th><th className="th">Contacts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {children.map((c) => (
                <tr key={c.id}>
                  <td className="td font-medium">
                    <Link className="text-teal-800 underline" href={`/children/${c.id}`}>{c.firstName} {c.lastName}</Link>
                    {c.leftDate && <span className="ml-2 text-xs text-gray-600">(left {formatDate(c.leftDate)})</span>}
                  </td>
                  <td className="td">{formatDate(c.dateOfBirth)}</td>
                  <td className="td">{age(c.dateOfBirth)}</td>
                  <td className="td">{c.keyPerson?.name ?? <span className="text-amber-700">Not assigned</span>}</td>
                  <td className="td">{c.allergies ? <span className="font-semibold text-red-700">{c.allergies}</span> : "None recorded"}</td>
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
