import { evaluationDate } from "../changes";
import type { stateInfo as info } from "../data";
import { feeCost, penaltyOf } from "../fee";
import type { ItemDraft, Presence, ResolvedProfile } from "../types";

const physical = (x: Presence) => x.home || x.employeeCount > 0 || x.hasProperty;
const FREE = (note: string) => ({ basis: "none" as const, amount: 0, currency: "USD" as const, note });

export function louisianaIncomeReturns(
  x: Presence,
  p: ResolvedProfile,
  s: ReturnType<typeof info>,
): ItemDraft[] {
  if (p.taxTreatment === "sole_prop") {
    // Federally disregarded entities are not separate Louisiana corporations.
    return [];
  }
  const statutory = "https://www.legis.la.gov/legis/Law.aspx?d=101072";
  const nominal = "15th day of the fifth month after year-end; next business day if necessary";
  const base = {
    category: "filing" as const,
    jurisdiction: "state" as const,
    state: "LA",
    authority: s.revenue.name,
    rrule: "FREQ=YEARLY",
    anchor: "assigned",
    deadline: nominal,
    reason: x.home ? "Business operates in LA" : "Business has employees or property in LA",
  };
  if (p.taxTreatment === "partnership") {
    return [
      {
        ...base,
        title: "File the Louisiana partnership informational return (IT-565)",
        description:
          "A partnership doing business in Louisiana generally files IT-565 as an informational return. The partnership usually does not pay corporate income tax. Review Form R-6922 composite reporting for nonresident partners and its exceptions, including qualifying agreements to file separately; review any state pass-through entity tax election separately.",
        url: [
          "https://www.legis.la.gov/legis/Law.aspx?d=101459",
          statutory,
          "https://revenue.louisiana.gov/businesses/widely-used-tax-types/partnership-tax/",
        ],
        formId: "IT-565",
      },
    ];
  }
  if (p.taxTreatment === "s_corp" && (evaluationDate() ?? "2026-01-01") >= "2026-01-01") {
    return [
      {
        ...base,
        title: "File the Louisiana S corporation information return (CIT-620Si)",
        description:
          "Louisiana treats an S corporation as a flow-through entity for tax periods beginning on or after January 1, 2026. File the state informational return and consider optional composite filing for nonresident shareholders. For a tax period that began before January 1, 2026, use the prior rules instead.",
        url: [
          "https://revenue.louisiana.gov/businesses/widely-used-tax-types/corporate-income-franchise-tax/",
          "https://dam.ldr.la.gov/lawspolicies/RIB%2025-032-S%20corp.%20changes.pdf",
          statutory,
        ],
        formId: "CIT-620Si",
        filingMethod: ["online"],
      },
    ];
  }
  if (p.taxTreatment === "nonprofit" || p.hasTaxExemptStatus) {
    return [
      {
        ...base,
        title: "Check Louisiana corporation income filing and exemption for nonprofits",
        description:
          "A nonprofit should verify Louisiana income tax exemption with the Department of Revenue rather than assuming federal recognition removes all Louisiana filing duties. If not exempt, confirm the applicable return and deadline.",
        kind: "prompt",
        verificationLevel: "page_only",
        url: s.links.entityTax,
      },
    ];
  }
  return [
    {
      ...base,
      title: "File the Louisiana corporation income tax return (CIT-620)",
      description:
        "Louisiana's corporate income tax rate is 5.5% for tax periods beginning on or after January 1, 2025. File and pay by the 15th day of the fifth month after the accounting period closes (normally May 15 for calendar-year filers). Make estimated payments if expected tax after credits is $1,000 or more. The separate corporation franchise tax was repealed for periods beginning on or after January 1, 2026.",
      url: [...s.links.entityTax, statutory],
      formId: "CIT-620",
    },
  ];
}

export function louisianaSalesTax(x: Presence, reason: string, s: ReturnType<typeof info>): ItemDraft[] {
  const remote = !physical(x);
  const links = remote
    ? [
        "https://remotesellers.louisiana.gov/",
        "https://legis.la.gov/Legis/Law.aspx?d=101815&p=y",
        "https://www.legis.la.gov/legis/Law.aspx?d=1186690",
      ]
    : [
        "https://revenue.louisiana.gov/businesses/general-sales-and-use-taxes/general-sales-use-tax/",
        "https://parishe-file.revenue.louisiana.gov/default_1.aspx",
      ];
  const agency = remote ? "Louisiana Sales and Use Tax Commission for Remote Sellers" : s.revenue.name;
  return [
    {
      title: remote
        ? "Register with the Louisiana Remote Sellers Commission"
        : "Louisiana sales tax account (LaTAP) (Louisiana)",
      category: "permit",
      jurisdiction: "state",
      state: "LA",
      authority: agency,
      description: remote
        ? "An out-of-state seller without physical Louisiana presence generally registers with the Commission after gross delivered Louisiana sales exceed $100,000 in the current or prior calendar year. Do not apply the old 200-transaction test. A marketplace facilitator handles collection on qualifying facilitated sales; review your own sales separately."
        : "Register for Louisiana state sales and use tax through LaTAP before making taxable sales. Confirm separate registration with any applicable parish collector. Digital products and specified software access or information services may also be taxable.",
      frequency: "once",
      ...(remote ? {} : feeCost({ feeDetail: s.salesTax.permitFee })),
      reason,
      url: links,
    },
    {
      title: remote
        ? "File combined Louisiana remote sales and use tax returns"
        : "File sales tax returns and remit tax (Louisiana)",
      category: "payment",
      jurisdiction: "state",
      state: "LA",
      authority: agency,
      description: remote
        ? "Use the Commission's combined state and local return for your qualifying direct remote sales, following your assigned filing period and the Commission calendar. Apply the rates and bases for the destination. Do not file a separate parish return for those remote sales."
        : "The state sales tax rate is 5% for current periods through December 31, 2029, plus applicable local rates. File and pay electronically by the 20th of the month after your assigned monthly or quarterly period; check the department calendar for nonbusiness days. Confirm applicable parish reporting before filing.",
      frequency: "ongoing",
      deadline: remote
        ? "Follow the Commission's assigned filing period and calendar"
        : "20th of the following month after the assigned monthly or quarterly period",
      ...penaltyOf(s.salesTax),
      cost: FREE("There is no fee to file; the tax is the amount the return reports."),
      reason,
      url: links,
    },
    ...(remote
      ? []
      : [
          {
            title: "Register with applicable Louisiana parish sales tax collectors",
            category: "registration" as const,
            jurisdiction: "county" as const,
            state: "LA",
            authority: "Applicable Louisiana parish sales tax collector",
            description:
              "A Louisiana physical seller confirms registration and filing with the applicable local parish collector. Parish E-File can submit covered state and local returns after registration; use the parish's assigned schedule.",
            frequency: "once" as const,
            reason,
            url: ["https://parishe-file.revenue.louisiana.gov/default_1.aspx"],
          },
        ]),
  ];
}

/** Presence entries that must register to collect sales tax, with the reason. */
