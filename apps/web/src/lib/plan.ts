import {
  analyzeInputs,
  buildCalendar,
  estimateCosts,
  evaluate,
  planLaunch,
  toICS,
  type BusinessProfile,
  type Scope,
} from "business-obligations";
import { isVerified, todayIso, type ConditionalItem } from "business-obligations-ui";

function addYears(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + n);
  return d.toISOString().slice(0, 10);
}

interface AnalyzeOptions {
  asOf?: string;
  isNew?: boolean;
  /** Only the federal rules, which need no place: for when none is known. */
  federalOnly?: boolean;
}

/**
 * Items that are not in the result but would be if a detail that is still unknown turned out differently. `analyzeInputs`
 * says which item ids each alternative value adds; the items themselves come from evaluating with that value.
 */
export function conditionalItems(
  profile: BusinessProfile,
  result: ReturnType<typeof evaluate>,
  analysis: ReturnType<typeof analyzeInputs>,
  asOf: string,
  scope?: Scope,
): ConditionalItem[] {
  const have = new Set(result.items.map((item) => item.id));
  // Only what is unknown: a detail the person gave is settled, so what it would change is not "conditional".
  const unknown = new Set<string>(analysis.defaultsUsed.map((input) => input.field));
  const found = new Map<string, ConditionalItem>();
  for (const sensitivity of analysis.sensitivity) {
    for (const change of unknown.has(sensitivity.field) ? sensitivity.changes : []) {
      const added = new Set(change.added.filter((id) => !have.has(id)));
      if (added.size === 0) {
        continue;
      }
      const alternative = evaluate({ ...profile, [sensitivity.field]: change.value }, { asOf, scope });
      for (const item of alternative.items) {
        if (!added.has(item.id)) {
          continue;
        }
        const entry = found.get(item.id) ?? { item, when: [] };
        const same = entry.when.find((w) => w.field === sensitivity.field);
        if (same) {
          same.values.push(change.value);
        } else {
          entry.when.push({ field: sensitivity.field, values: [change.value] });
        }
        found.set(item.id, entry);
      }
    }
  }
  return [...found.values()];
}

/** What it costs to get open: each launch step's fee once, with nothing for the years after. */
function launchCosts(plan: ReturnType<typeof planLaunch>, profile: ReturnType<typeof evaluate>["profile"]) {
  const costs = estimateCosts(
    plan.steps.map((step) => step.item),
    { profile, ownerCount: profile.ownerCount },
  );
  return {
    ...costs,
    oneTime: costs.lines.reduce((sum, line) => sum + line.amount, 0),
    annual: 0,
    // fees that exist but have no amount yet (not researched, or they depend on something)
    unconfirmed: costs.unknown.length,
  };
}

const isOngoing = (item: { frequency: string }) => item.frequency !== "once";

/** What the business pays each year once it is formed: the recurring fees, without the one-time launch ones. */
function ongoingCosts(profile: BusinessProfile, asOf: string) {
  const formed = evaluate({ ...profile, isFormed: true }, { asOf });
  const costs = estimateCosts(formed.items, {
    profile: formed.profile,
    ownerCount: formed.profile.ownerCount,
  });
  // What the "per year" figure hides: the fees paid every two years, at their real amount.
  const biennial = costs.lines
    .filter((line) => line.frequency === "biennial")
    .reduce((sum, line) => sum + line.amount, 0);
  return { ...costs, oneTime: 0, biennial };
}

/** Runs every analysis the playground shows. Throws the library's errors for the UI to display. */
export function analyze(profile: BusinessProfile, options: AnalyzeOptions = {}) {
  const asOf = options.asOf || todayIso();
  // Every view answers for the same business: a new one has not formed yet, so its annual reports and returns
  // are not on the calendar and "what if" starts from the unformed profile.
  const current = { ...profile, isFormed: !options.isNew };
  const scope = options.federalOnly ? "federal" : undefined;
  const result = evaluate(current, { asOf, scope });
  const fullPlan = planLaunch(profile, {
    startDate: asOf,
    scope,
  });
  // The launch plan is what happens before opening; the steps after it are recurring obligations, listed on the
  // obligations tab instead.
  const plan = {
    ...fullPlan,
    phases: fullPlan.phases.filter((phase) => phase.id !== "operate"),
    steps: fullPlan.steps.filter((step) => step.phase !== "operate"),
  };
  const afterOpening = fullPlan.steps.filter((step) => step.phase === "operate").map((step) => step.item);
  const ongoing = [
    ...new Map([...result.items.filter(isOngoing), ...afterOpening].map((i) => [i.id, i])).values(),
  ];
  const calendar = buildCalendar(current, { from: asOf, to: addYears(asOf, 1), scope });
  const analysis = analyzeInputs(current, { asOf, scope });
  const conditional = conditionalItems(current, result, analysis, asOf, scope);
  return {
    federalOnly: Boolean(options.federalOnly),
    result,
    plan,
    conditional,
    // One-time items (formation, first permits) belong to the launch plan; the obligations tab is what recurs.
    ongoing,
    ongoingConditional: conditional.filter(({ item }) => isOngoing(item)),
    events: calendar.events,
    ics: toICS(calendar.events, { calendarName: "Compliance deadlines" }),
    costs: launchCosts(plan, result.profile),
    ongoingCosts: ongoingCosts(current, asOf),
    analysis,
  };
}

export type Analysis = ReturnType<typeof analyze>;

/** What the result summary shows: size, nearest deadline, how much of the data is verified, and caveats. */
export function summarize(result: Analysis["result"], items = result.items) {
  const dated = items
    .filter((i): i is typeof i & { nextDue: string } => Boolean(i.nextDue) && i.nextDue! >= result.asOf)
    .sort((a, b) => a.nextDue.localeCompare(b.nextDue));
  const in30 = new Date(`${result.asOf}T00:00:00Z`);
  in30.setUTCDate(in30.getUTCDate() + 30);
  const horizon = in30.toISOString().slice(0, 10);
  return {
    total: items.length,
    verified: items.filter(isVerified).length,
    stale: items.filter((i) => i.provenance?.stale).length,
    next: dated[0],
    dueSoon: dated.filter((i) => i.nextDue <= horizon).length,
    hasCityData: result.items.some((i) => i.jurisdiction === "city" && i.ruleId === "local.seeded-city"),
    hasCountyData: result.items.some(
      (i) => i.jurisdiction === "county" && i.ruleId === "local.seeded-county",
    ),
    changes: result.upcomingChanges,
  };
}
