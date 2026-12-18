import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { defaultConfig } from "@tamagui/config/v6";
import { TamaguiProvider, createTamagui } from "tamagui";
import { localizePlan, planLaunch, type BusinessProfile, type ComplianceItem } from "business-obligations";
import { es } from "business-obligations/locales/es";
import {
  ExternalLink,
  FilterBar,
  facetOptions,
  filterObligations,
  LaunchList,
  messages,
  ObligationsList,
  type ObligationFilters,
} from "../index";
import { describeCondition, withoutImplied } from "./ObligationCard";
import { stepLayers } from "./StepTree";

const profile: BusinessProfile = {
  entityType: "llc",
  zip: "60601",
  city: "Chicago",
  county: "Cook",
  industry: "restaurant",
  employeeCount: 3,
  sellsTaxableGoods: true,
};

const filters = (overrides: Partial<ObligationFilters> = {}): ObligationFilters => ({
  jurisdiction: "all",
  query: "",
  ...overrides,
});

const tamaguiConfig = createTamagui(defaultConfig);

const DUE_CHIP = />Due [A-Z][a-z]{2} \d/;

describe("business-obligations-ui", () => {
  const plan = planLaunch(profile, { startDate: "2026-11-02" });
  const items = plan.result.items;
  const render = (node: ReactElement) =>
    renderToStaticMarkup(
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        {node}
      </TamaguiProvider>,
    );

  it("groups by date, soonest first, with the level on each card", () => {
    const html = render(
      <ObligationsList
        items={items}
        asOf="2026-11-02"
        filters={filters()}
        onFilters={() => undefined}
        groupBy="date"
      />,
    );
    expect(html).toMatch(/Next 30 days|Later|Recurring, no fixed date|Overdue/);
    expect(html).not.toMatch(/>Federal<\/h2>/);
    for (const item of items) {
      expect(html).toContain(item.title.replaceAll("&", "&amp;").replaceAll("'", "&#x27;"));
    }
  });

  it("counts every obligation under All while another level is selected", () => {
    const html = render(
      <ObligationsList
        items={items}
        asOf="2026-11-02"
        filters={filters({ jurisdiction: "federal" })}
        onFilters={() => undefined}
      />,
    );
    expect(html.replace(/<[^>]+>|<!-- -->/g, "")).toContain(`All ${String(items.length)}`);
  });

  it("shows compact levels in short, keeping every item and linking to the level", () => {
    const html = render(
      <ObligationsList
        items={items}
        asOf="2026-11-02"
        filters={filters()}
        onFilters={() => undefined}
        compactLevels={["state", "federal"]}
        levelLinks={{ state: { href: "/manage/illinois", label: "All Illinois requirements" } }}
      />,
    );
    for (const item of items) {
      expect(html).toContain(item.title.replaceAll("&", "&amp;").replaceAll("'", "&#x27;"));
    }
    expect(html).toContain('href="/manage/illinois"');
  });

  it("filters by jurisdiction, search text, and confidence", () => {
    const federal = filterObligations(items, filters({ jurisdiction: "federal" }));
    expect(federal.length).toBeGreaterThan(0);
    expect(federal.every((item) => item.jurisdiction === "federal")).toBe(true);

    const searched = filterObligations(items, filters({ query: "ein" }));
    expect(searched.some((item) => item.title.toLowerCase().includes("ein"))).toBe(true);
  });

  it("hides jurisdiction filters with no items", () => {
    const stateItems = items.filter((item) => item.jurisdiction === "state");
    const html = render(
      <ObligationsList
        items={stateItems}
        asOf="2026-11-02"
        filters={filters()}
        onFilters={() => undefined}
      />,
    );
    expect(html).toContain("State");
    expect(html).not.toContain("City");
    expect(html).not.toContain("County");
  });

  it("shows items that apply only under conditions inside the group of their level, with what would bring them in", () => {
    const item = items[0];
    if (!item) {
      throw new Error("expected launch fixture to contain an obligation");
    }
    const maybe = { ...item, id: "maybe-1", title: "Only with a payroll" };
    const render = (locale?: "es", query = "") =>
      renderToStaticMarkup(
        <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
          <ObligationsList
            items={items}
            conditional={[
              {
                item: maybe,
                when: [
                  { field: "employeeCount", values: [500] },
                  { field: "fullTimeEmployeeCount", values: [100, 500] },
                  { field: "homeBased", values: [true] },
                ],
              },
            ]}
            asOf="2026-11-02"
            filters={filters({ query })}
            onFilters={() => undefined}
            locale={locale}
          />
        </TamaguiProvider>,
      );
    const html = render();
    expect(html).toContain("conditionally applicable");
    expect(html).toContain("Only with a payroll");
    expect(html).toContain("Applies if");
    expect(html).toContain("number of employees: more than 499");
    expect(html).toContain("number of full-time employees: more than 99");
    expect(html).toContain("home-based business");
    expect(html).not.toContain("home-based business: yes");
    // it sits in the group of its own level, after the items there that do apply, and goes away with the search
    const level = (item.jurisdiction[0]?.toUpperCase() ?? "") + item.jurisdiction.slice(1);
    expect(html.indexOf("Only with a payroll")).toBeGreaterThan(html.indexOf(`${level}</`));
    expect(render(undefined, "zzzz-no-match")).not.toContain("conditionally applicable");
    expect(render("es")).toContain("aplicables según condiciones");
    // without the prop there is no section
    expect(
      renderToStaticMarkup(
        <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
          <ObligationsList items={items} asOf="2026-11-02" filters={filters()} onFilters={() => undefined} />
        </TamaguiProvider>,
      ),
    ).not.toContain("conditionally applicable");
  });

  it("describes a condition tree in words", () => {
    const m = messages.en;
    const naics = { field: "naics", op: "startsWith" as const, value: ["7225", "7224"] };
    const lodging = { field: "activities", op: "in" as const, value: ["lodging"] };
    expect(describeCondition(m, { group: "employees" })).toBe("has employees");
    expect(describeCondition(m, { all: [{ group: "employees" }, { any: [naics, lodging] }] })).toBe(
      "has employees; (NAICS code starts with 7225, 7224 or activities is one of lodging)",
    );
    expect(describeCondition(m, { not: { group: "trade_name" } })).toBe("not uses a trade name");
  });

  it("hides the full-time headcount condition when the headcount one already covers it", () => {
    const employees = (values: number[]) => ({ field: "employeeCount", values });
    const fullTime = (values: number[]) => ({ field: "fullTimeEmployeeCount", values });
    const home = { field: "homeBased", values: [true] };
    // any employee is enough, so a full-time employee adds nothing
    expect(withoutImplied([employees([1, 2]), fullTime([1, 2]), home])).toEqual([employees([1, 2]), home]);
    // a full-time threshold above the headcount one is implied too: 20 full-time staff are 20 employees
    expect(withoutImplied([employees([5]), fullTime([20])])).toEqual([employees([5])]);
    // fewer full-time staff than the headcount asks for is a different way in, so it stays
    expect(withoutImplied([employees([500]), fullTime([100, 500])])).toEqual([
      employees([500]),
      fullTime([100, 500]),
    ]);
    // alone, or next to a condition that is not a headcount, it is shown
    expect(withoutImplied([fullTime([1])])).toEqual([fullTime([1])]);
    expect(withoutImplied([home, fullTime([1])])).toEqual([home, fullTime([1])]);
    expect(withoutImplied([])).toEqual([]);
  });

  it('shows only "has employees" when both headcount conditions would bring an item in', () => {
    const item = items.at(0);
    if (!item) {
      throw new Error("expected launch fixture to contain an obligation");
    }
    const render = (locale?: "es") =>
      renderToStaticMarkup(
        <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
          <ObligationsList
            items={items}
            conditional={[
              {
                item: { ...item, id: "maybe-2", title: "Only with staff" },
                when: [
                  { field: "employeeCount", values: [1, 2] },
                  { field: "fullTimeEmployeeCount", values: [1, 2] },
                ],
              },
            ]}
            asOf="2026-11-02"
            filters={filters()}
            onFilters={() => undefined}
            locale={locale}
          />
        </TamaguiProvider>,
      );
    expect(render()).toContain("has employees");
    expect(render()).not.toContain("has full-time employees");
    expect(render("es")).toContain("tiene empleados");
    expect(render("es")).not.toContain("tiene empleados a tiempo completo");
  });

  it("keeps the conditional group of a date-grouped list behind a closed disclosure, and the note free of the launch plan", () => {
    const item = items[0];
    const maybe = { ...item, id: "maybe-3", title: "Only with a payroll" };
    const html = renderToStaticMarkup(
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        <ObligationsList
          items={items}
          conditional={[{ item: maybe, when: [{ field: "employeeCount", values: [1, 2] }] }]}
          asOf="2026-11-02"
          filters={filters()}
          onFilters={() => undefined}
          groupBy="date"
        />
      </TamaguiProvider>,
    );
    // heading and count stay visible; the cards are in the page, inside a <details> that is not open
    expect(html).toContain("Conditionally applicable");
    expect(html).toContain("Show the 1 that may apply");
    const start = html.indexOf("Show the 1 that may apply");
    expect(html.lastIndexOf("<details", start)).toBeGreaterThan(-1);
    expect(html.slice(html.lastIndexOf("<details", start), start)).not.toMatch(/\bopen\b/);
    expect(html.indexOf("Only with a payroll")).toBeGreaterThan(start);
    expect(html).not.toContain("launch plan");
  });

  it("keeps the steps of a layer in the plan's order", () => {
    // every step that waits for nothing is in the first layer, in plan order, whatever its dates
    const first = stepLayers(plan.steps)[0] ?? [];
    expect(first.map((step) => step.item.id)).toEqual(
      plan.steps.filter((step) => step.dependsOn.length === 0).map((step) => step.item.id),
    );
  });

  it("shows conditionally applicable items in the launch list too, grouped by level, without a checkbox", () => {
    const item = items[0];
    if (!item) {
      throw new Error("expected launch fixture to contain an obligation");
    }
    const maybe = { ...item, id: "maybe-2", title: "Only with a payroll" };
    const conditional = [{ item: maybe, when: [{ field: "employeeCount", values: [1, 2] }] }];
    const html = render(<LaunchList plan={plan} costs={plan.costs} conditional={conditional} />);
    expect(html).toContain("Conditionally applicable");
    expect(html).toContain("Only with a payroll");
    expect(html).toContain("Applies if");
    expect(html).not.toContain("step-maybe-2");
    expect(render(<LaunchList plan={plan} costs={plan.costs} />)).not.toContain("Conditionally applicable");
  });

  it("lists the city first, then the county, the state and the federal rules", () => {
    const html = renderToStaticMarkup(
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        <ObligationsList items={items} asOf="2026-11-02" filters={filters()} onFilters={() => undefined} />
      </TamaguiProvider>,
    );
    const headings = ["City", "County", "State", "Federal"]
      .map(
        (level) =>
          html.includes(`<h2`, html.indexOf(`>${level}</h2>`) - 400) && html.indexOf(`>${level}</h2>`),
      )
      .filter((index): index is number => typeof index === "number" && index >= 0);
    expect(headings.length).toBeGreaterThan(1);
    expect(headings).toEqual([...headings].sort((a, b) => a - b));
  });

  it("renders the launch list with stats and accessible step controls", () => {
    const html = renderToStaticMarkup(
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        <LaunchList plan={plan} costs={plan.costs} />
      </TamaguiProvider>,
    );
    expect(html).toContain("File formation");
    expect(html).toContain("Known fees");
    expect(html).toContain("from Nov 2, 2026");
    expect(html).not.toContain("No confirmed fees");
    // a button with the checkbox role, named by its label (`htmlFor`), that is not checked yet
    expect(html).toMatch(/<button[^>]*role="checkbox"[^>]*aria-checked="false"/);
    expect(html).toMatch(/<label[^>]*for="step-/);
  });

  it("opens external links in new tabs and nofollows non-government links", () => {
    const html = render(
      <>
        <ExternalLink url="https://www.irs.gov/">Government</ExternalLink>
        <ExternalLink url="https://github.com/">Other</ExternalLink>
      </>,
    );
    expect(html).toContain('href="https://github.com/"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
  });

  it("renders the obligation context, text deadlines, and category counts", () => {
    const first = items[0];
    if (!first) {
      throw new Error("expected launch fixture to contain an obligation");
    }
    const item = { ...first, penalty: undefined };
    const withTextDeadline = {
      ...item,
      id: `${item.id}-text-deadline`,
      title: `${item.title} text deadline`,
      nextDue: undefined,
      deadline: "Before opening",
    };
    const html = renderToStaticMarkup(
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        <ObligationsList
          items={[withTextDeadline, ...items]}
          asOf="2026-11-02"
          filters={filters({ query: "text deadline" })}
          onFilters={() => undefined}
        />
      </TamaguiProvider>,
    );
    // the list is led by its filters; there is no heading or count above them
    expect(html).not.toContain("Find an obligation");
    expect(html).not.toContain("Showing 1 of");
    expect(html).toContain("Search obligations");
    expect(html).toContain("All");
    expect(html).toContain("Federal");
    expect(html).toContain("State");
    expect(html).toContain("Before opening");
    expect(html).toContain("Fee");
    expect(html).toContain("If late");
    expect(html).toContain("Not listed");
    expect(html).toContain("Clear filters");
    expect(html).toContain('href="https://');
    expect(html).not.toContain("text-align:center");
  });

  const some = items.slice(0, 6);

  it("offers each category, frequency and agency the items have, and counts them", () => {
    const first = some[0];
    if (!first) {
      throw new Error("expected launch fixture to contain an obligation");
    }
    const categories = facetOptions(some, filters(), "category");
    expect(categories.map((option) => option.value).sort()).toEqual(
      [...new Set(some.map((item) => item.category))].sort(),
    );
    expect(categories.reduce((sum, option) => sum + option.count, 0)).toBe(some.length);
    // a value the package has no name for still gets a choice, and filters
    const odd = { ...first, id: "odd", category: "brand-new_kind" as ComplianceItem["category"] };
    expect(facetOptions([...some, odd], filters(), "category").map((option) => option.value)).toContain(
      "brand-new_kind",
    );
    expect(filterObligations([...some, odd], filters({ category: "brand-new_kind" }))).toEqual([odd]);
  });

  it("counts a choice against the other filters, and keeps the chosen value even with no item left", () => {
    const federalOnly = facetOptions(some, filters({ jurisdiction: "federal" }), "authority");
    expect(federalOnly.reduce((sum, option) => sum + option.count, 0)).toBe(
      some.filter((item) => item.jurisdiction === "federal").length,
    );
    const gone = facetOptions(some, filters({ authority: "Nowhere Agency" }), "authority");
    expect(gone.find((option) => option.value === "Nowhere Agency")?.count).toBe(0);
  });

  it("shows a filter only when the items differ in it", () => {
    const same = some.map((item) => ({ ...item, frequency: "annual" as const }));
    const html = render(<FilterBar items={same} filters={filters()} onFilters={() => undefined} />);
    expect(html).not.toContain("How often");
    const varied = render(
      <FilterBar
        items={[{ ...(same[0] as ComplianceItem), frequency: "monthly" }, ...same]}
        filters={filters()}
        onFilters={() => undefined}
      />,
    );
    expect(varied).toContain("How often");
    expect(varied).toContain("Monthly");
  });
});

describe("business-obligations-ui in Spanish", () => {
  const plan = planLaunch(profile, { startDate: "2026-11-02" });
  const spanish = localizePlan(plan, es);
  const render = (node: ReactElement) =>
    renderToStaticMarkup(
      <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
        {node}
      </TamaguiProvider>,
    );

  it("shows the launch list in Spanish, with Spanish dates and relative times", () => {
    const html = render(<LaunchList plan={spanish} costs={spanish.costs} locale="es" onToggle={() => {}} />);
    expect(html).toContain("Presentar la constitución");
    expect(html).toContain("Listo para operar");
    expect(html).toContain("Tarifas conocidas");
    expect(html).toContain("Guardado en este navegador");
    // the relative note names the date it counts from, so a copy read later stays correct
    expect(html).toMatch(/desde el [^<]*2026/);
    expect(html).not.toContain("Sin tarifas confirmadas");
    expect(html).toContain("Preparar la presentación");
    expect(html).not.toContain("File formation");
    expect(html).not.toContain("Known fees");
    // Dates and relative times come from Intl in the locale: "2 nov 2026", "en 7 días".
    expect(html).toMatch(/\d{1,2} \w{3,4}\.? 2026/);
    expect(html).toContain("días");
    // US conventions for money: "$4.50", not "4,50 US$".
    expect(html).toMatch(/\$\d/);
    expect(html).not.toContain("US$");
  });

  it("shows the obligations list in Spanish", () => {
    const html = render(
      <ObligationsList
        items={spanish.result.items}
        asOf="2026-11-02"
        filters={filters()}
        onFilters={() => undefined}
        locale="es"
      />,
    );
    expect(html).not.toContain("Buscar una obligación");
    expect(html).not.toContain("Mostrando");
    expect(html).toContain("Estatal");
    expect(html).toContain("Anual");
    expect(html).not.toContain("Find an obligation");
    expect(html).not.toContain("Showing");
  });

  it("keeps English as the default and for unknown languages", () => {
    const base = render(<LaunchList plan={plan} costs={plan.costs} />);
    expect(render(<LaunchList plan={plan} costs={plan.costs} locale="en" />)).toBe(base);
    expect(base).toContain("Known fees");
    // A language without a table falls back to English text but formats dates for the locale.
    expect(render(<LaunchList plan={plan} costs={plan.costs} locale="fr" />)).toContain("Known fees");
  });

  it("accepts a custom message table for another language", () => {
    const html = render(
      <LaunchList
        plan={plan}
        costs={plan.costs}
        locale="fr"
        messages={{ ...messages.en, knownFees: "Frais connus", fileFormation: "Constitution" }}
      />,
    );
    expect(html).toContain("Frais connus");
    expect(html).toContain("Constitution");
  });

  it("finds Spanish text typed without accents", () => {
    const item = spanish.result.items.find((i) => /[áéíóúñ]/i.test(i.title));
    if (!item) {
      throw new Error("expected a Spanish title with an accent");
    }
    const plain = item.title.normalize("NFD").replace(/\p{M}/gu, "").slice(0, 12);
    const found = filterObligations(spanish.result.items, filters({ query: plain }));
    expect(found.some((candidate) => candidate.id === item.id)).toBe(true);
    // Upper case and accents do not matter.
    expect(filterObligations(spanish.result.items, filters({ query: plain.toUpperCase() })).length).toBe(
      found.length,
    );
  });

  it("has Spanish text for every message", () => {
    const keys = (value: unknown): string[] =>
      value && typeof value === "object"
        ? Object.entries(value).flatMap(([key, inner]) =>
            typeof inner === "object" ? keys(inner).map((k) => `${key}.${k}`) : [key],
          )
        : [];
    expect(keys(messages.es).sort()).toEqual(
      keys(messages.en)
        .sort()
        .filter((k) => !k.startsWith("fields."))
        .concat(keys(messages.es).filter((k) => k.startsWith("fields.")))
        .sort(),
    );
    expect(Object.keys(messages.es.fields).sort()).toEqual(Object.keys(messages.en.fields).sort());
  });

  it("keeps one heading hierarchy: no h1, h2 for jurisdictions, h3 for obligations", () => {
    const launch = render(<LaunchList plan={plan} locale="en" />);
    expect(launch).not.toContain("<h1");

    const list = render(
      <ObligationsList
        items={plan.result.items}
        asOf={plan.result.asOf}
        filters={filters()}
        onFilters={() => {}}
        locale="en"
      />,
    );
    expect(list).not.toContain("<h1");
    expect(list).toContain("<h2");
    expect(list).toContain("<h3");
  });

  it("does not label a phase-end license target as statutory merely because the item has deadline prose", () => {
    const plan = planLaunch(
      { entityType: "llc", state: "CA", city: "Bakersfield", county: "Kern" },
      { startDate: "2026-12-09" },
    );
    const licensePhase = plan.phases.find((phase) => phase.id === "license")!;
    const license = licensePhase.steps.find((step) => step.item.title.includes("Bakersfield business tax"))!;
    expect(license.item.deadline).toBeTruthy();
    expect(license.legalDeadline).toBeUndefined();
    expect(license.target).toBe(licensePhase.end);
    const html = render(
      <LaunchList
        plan={{ ...plan, steps: [license], phases: [{ ...licensePhase, steps: [license] }] }}
        locale="en"
      />,
    );
    expect(html).not.toContain("Suggested planning date:");
    expect(html).not.toMatch(DUE_CHIP);
  });

  it("does not show a date projected from registration as if it were the law's", () => {
    const ca = planLaunch(
      { entityType: "llc", state: "CA", city: "Bakersfield", county: "Kern" },
      { startDate: "2026-12-11" },
    );
    const phase = ca.phases.find((p) => p.id === "register")!;
    const statement = phase.steps.find((s) => s.item.ruleId === "state.ca-initial-statement")!;
    const html = render(
      <LaunchList
        plan={{ ...ca, steps: [statement], phases: [{ ...phase, steps: [statement] }] }}
        locale="en"
      />,
    );
    expect(html).not.toMatch(DUE_CHIP);
    expect(html).not.toContain("Suggested planning date:");
  });

  it("keeps a confirmed registration date statutory and the unknown LLC fee undated", () => {
    const ca = planLaunch(
      {
        entityType: "llc",
        state: "CA",
        city: "Visalia",
        county: "Tulare",
        californiaRegistrationDate: "2026-12-18",
      },
      { startDate: "2026-12-11" },
    );
    const renderStep = (part: string) => {
      const phase = ca.phases.find((p) => p.steps.some((s) => s.item.id.includes(part)))!;
      const step = phase.steps.find((s) => s.item.id.includes(part))!;
      const filtered = { ...ca, steps: [step], phases: [{ ...phase, steps: [step] }] };
      return render(<LaunchList plan={filtered} locale="en" />);
    };
    const actual = renderStep("ca-initial-statement");
    expect(actual).toMatch(DUE_CHIP);
    expect(actual).toContain("Mar 18, 2027");
    const fee = renderStep("llc-fee");
    expect(fee).toContain("Form 3536");
    expect(fee).not.toMatch(DUE_CHIP);
    expect(fee).not.toContain("Jun 15, 2027");
  });

  it("shows level, fee and due or recurrence as chips on every step card, never an unknown fee as $0", () => {
    const html = render(<LaunchList plan={plan} locale="en" />);
    const cards = html.split('id="step-card-').slice(1);
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card).toMatch(/>(Federal|State|County|City)</);
      expect(card).toMatch(/>(Fee [^<]+|Fee varies|No fee|Fee not confirmed)</);
      expect(card).toMatch(
        />(Due [^<]+|One-time|Annual|Ongoing|Every [^<]+|Twice a year|Quarterly|Monthly|Per event)</,
      );
    }
    expect(html).not.toContain("Fee $0");
    // the due date is said once per card, not again as a line of its own
    expect(html).not.toContain("Statutory deadline:");
  });

  it("speaks Spanish in the step chips", () => {
    const html = render(<LaunchList plan={plan} locale="es" />);
    expect(html).toMatch(/>(Federal|Estatal|Condado|Ciudad)</);
    expect(html).toMatch(/>(Tarifa [^<]+|Tarifa variable|Sin tarifa|Tarifa sin confirmar)</);
    expect(html).toMatch(/>Vence [^<]+</);
  });

  it("labels a statutory deadline with what triggers it, and shows no suggested dates", () => {
    const html = render(<LaunchList plan={plan} locale="en" />);
    expect(html).not.toContain("Suggested planning date:");
    expect(html).toMatch(DUE_CHIP);
    expect(html).toContain("Applies because:");
  });
});
