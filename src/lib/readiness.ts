// Inspection readiness: a guide made by OMG, not an Ofsted grade.
//
// The score covers two kinds of evidence an inspector may look for:
//  - records kept in this app (checked automatically), and
//  - things the app cannot see, which the childminder confirms in a checklist.
// Safeguarding is treated like Ofsted treats it: met or not met. Any
// safeguarding gap keeps the overall result at "Needs attention", whatever
// the percentage.
//
// Requirements were checked against the EYFS statutory framework for
// childminders and Ofsted's early years inspection approach (seven evaluation
// areas). Re-check the wording whenever either is updated.

export type Area =
  | "Safeguarding"
  | "Children's welfare and wellbeing"
  | "Curriculum and teaching"
  | "Inclusion"
  | "Leadership and governance";

export type Item = {
  key: string;
  area: Area;
  title: string;
  status: "ok" | "gap" | "na";
  detail?: string; // what is missing, or a reminder
  href?: string; // where to fix it
  weight: number;
  source: "records" | "checklist";
};

export type DateKind = "certificate" | "training" | "renewal";

export type ChecklistDef = {
  key: string;
  area: Area;
  title: string;
  help: string;
  date?: { kind: DateKind; label: string };
};

const YEARS_3 = 3 * 365 + 1;

export const CHECKLIST: ChecklistDef[] = [
  {
    key: "first_aid",
    area: "Safeguarding",
    title: "Current paediatric first aid certificate",
    help: "You, and any assistant left alone with children, hold a full paediatric first aid certificate. It must be renewed every 3 years.",
    date: { kind: "certificate", label: "Date on your certificate" },
  },
  {
    key: "safeguarding_training",
    area: "Safeguarding",
    title: "Safeguarding training kept up to date",
    help: "You can recognise signs of abuse and neglect and know who to contact. Many local authorities advise refreshing training every 2–3 years.",
    date: { kind: "training", label: "Date you last completed training" },
  },
  {
    key: "safeguarding_procedures",
    area: "Safeguarding",
    title: "Safeguarding procedures you can explain",
    help: "What you do if you're worried about a child or an allegation is made, and how mobile phones and cameras are used in your setting.",
  },
  {
    key: "suitability",
    area: "Safeguarding",
    title: "Ofsted knows everyone aged 16+ in your home",
    help: "Ofsted has suitability checks for assistants and anyone aged 16 or over who lives or works in your home, and you tell Ofsted about changes.",
  },
  {
    key: "safe_sleep",
    area: "Safeguarding",
    title: "Safe sleep",
    help: "Babies are put to sleep on their backs in a clear, safe space, and sleeping children are checked regularly.",
  },
  {
    key: "safer_eating",
    area: "Safeguarding",
    title: "Safer eating",
    help: "Children sit upright and are always in sight while eating, and food is prepared to reduce the risk of choking.",
  },
  {
    key: "child_info",
    area: "Children's welfare and wellbeing",
    title: "Health information before a child starts",
    help: "You find out about each child's allergies, dietary needs and health before they start.",
  },
  {
    key: "risk_assessment",
    area: "Children's welfare and wellbeing",
    title: "Risks checked in your home, garden and on outings",
    help: "You have checked for hazards and know how you keep children safe, including on outings.",
  },
  {
    key: "emergency_plan",
    area: "Children's welfare and wellbeing",
    title: "Emergency evacuation plan",
    help: "You have a plan for getting everyone out safely, for example in a fire, and you practise it.",
  },
  {
    key: "food_hygiene",
    area: "Children's welfare and wellbeing",
    title: "Food hygiene",
    help: "Anyone preparing food knows about food hygiene, and you are registered with your council as a food business if you provide food.",
  },
  {
    key: "curriculum",
    area: "Curriculum and teaching",
    title: "You can explain what each child is learning next",
    help: "You know what you want each child to learn next, why, and how your activities help. Inspectors talk to you about this.",
  },
  {
    key: "parents",
    area: "Curriculum and teaching",
    title: "Parents know how their child is getting on",
    help: "You regularly share each child's progress with their parents and suggest ways to support learning at home.",
  },
  {
    key: "send",
    area: "Inclusion",
    title: "Support for children with SEND",
    help: "You know how to spot when a child may need extra help and how to get support from your local authority's SEND or area SENCo team.",
  },
  {
    key: "insurance",
    area: "Leadership and governance",
    title: "Public liability insurance in date",
    help: "Your childminding insurance covers the children in your care.",
    date: { kind: "renewal", label: "Renewal date" },
  },
  {
    key: "complaints",
    area: "Leadership and governance",
    title: "Record of complaints",
    help: "You keep a record of any complaints from parents and what you did about them.",
  },
];

export type SavedCheck = { key: string; done: boolean; date: Date | null };

const WEIGHT_SAFEGUARDING = 3;
const WEIGHT_OTHER = 2;

/** Turns the childminder's saved answers into scored items. Unanswered items count as gaps. */
export function evaluateChecklist(saved: SavedCheck[], today: Date): Item[] {
  const byKey = new Map(saved.map((s) => [s.key, s]));
  return CHECKLIST.map((def) => {
    const s = byKey.get(def.key);
    const weight = def.area === "Safeguarding" ? WEIGHT_SAFEGUARDING : WEIGHT_OTHER;
    const base = { key: def.key, area: def.area, title: def.title, weight, source: "checklist" as const, href: "/readiness#checklist" };
    if (!s?.done) return { ...base, status: "gap" as const, detail: "Not confirmed yet." };
    if (def.date && s.date) {
      const days = (today.getTime() - s.date.getTime()) / 86_400_000;
      if (def.date.kind === "certificate" && days > YEARS_3) return { ...base, status: "gap" as const, detail: "Your certificate is more than 3 years old. Book a renewal course." };
      if (def.date.kind === "training" && days > YEARS_3) return { ...base, status: "gap" as const, detail: "Your training is more than 3 years old. Consider a refresher." };
      if (def.date.kind === "renewal" && days > 0) return { ...base, status: "gap" as const, detail: "The renewal date has passed. Check your cover is still in place." };
    }
    return { ...base, status: "ok" as const };
  });
}

export type Band = { key: "good" | "work" | "attention"; label: string };

export type Result = {
  percent: number;
  band: Band;
  safeguardingMet: boolean;
  items: Item[];
};

export function scoreItems(items: Item[]): Result {
  const counted = items.filter((i) => i.status !== "na");
  const total = counted.reduce((n, i) => n + i.weight, 0);
  const got = counted.filter((i) => i.status === "ok").reduce((n, i) => n + i.weight, 0);
  const percent = total === 0 ? 0 : Math.round((got / total) * 100);
  const safeguardingMet = !items.some((i) => i.area === "Safeguarding" && i.status === "gap");
  const band: Band =
    !safeguardingMet || percent < 70
      ? { key: "attention", label: "Needs attention" }
      : percent < 90
        ? { key: "work", label: "Some things to work on" }
        : { key: "good", label: "Looking good" };
  return { percent, band, safeguardingMet, items };
}
