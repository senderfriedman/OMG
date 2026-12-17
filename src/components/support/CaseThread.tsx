import type { CaseMessage } from "@prisma/client";
import { formatDateTime } from "@/lib/time";

// The conversation on a case, oldest first. Replies from the OMG team are highlighted.
export function CaseThread({ messages }: { messages: CaseMessage[] }) {
  return (
    <ol className="space-y-3">
      {messages.map((m) => (
        <li key={m.id} className={`rounded-2xl border-2 p-4 ${m.fromSupport ? "border-violet-200 bg-violet-50" : "border-[#f0e6d6] bg-white"}`}>
          <p className="text-sm font-bold text-[#4a4560]">
            {m.fromSupport ? `${m.authorName} (OMG team)` : m.authorName}
            <span className="font-normal text-gray-600"> · {formatDateTime(m.createdAt)}</span>
          </p>
          <p className="mt-2 whitespace-pre-wrap break-words">{m.body}</p>
        </li>
      ))}
    </ol>
  );
}
