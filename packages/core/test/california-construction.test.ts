import { buildCalendar, evaluate, planLaunch, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  const profile: BusinessProfile = {
    entityType: "llc",
    state: "CA",
    city: "Fresno",
    county: "Fresno",
    naics: "236118",
    employeeCount: 2,
  };
  const plan = (overrides: Partial<BusinessProfile> = {}) =>
    evaluate({ ...profile, ...overrides }, { asOf: "2026-12-10" }).items;
  const project = (id: string, overrides: Partial<BusinessProfile>) =>
    plan(overrides).find((item) => item.ruleId === `project.${id}`);
  const card = (part: string, overrides?: Partial<BusinessProfile>) =>
    plan(overrides).find((item) => item.title.includes(part));
  describe("construction compliance applicability and deadlines", () => {
    it("routes an explicitly unincorporated job to the county, not its postal city", () => {
      const work = { projectTypes: ["addition"] } satisfies Partial<BusinessProfile>;
      expect(project("building-permit", { ...work, inUnincorporatedArea: true })).toMatchObject({
        kind: "prompt",
        authority: "Fresno County building department",
        jurisdiction: "county",
      });
      expect(project("building-permit", { ...work, inUnincorporatedArea: false })).toMatchObject({
        authority: "Fresno (Fresno County) building department",
        jurisdiction: "city",
      });
      expect(
        project("building-permit", {
          ...work,
          state: "LA",
          city: "Shreveport",
          county: "Caddo Parish",
          inUnincorporatedArea: true,
        }),
      ).toMatchObject({ authority: "Caddo Parish building department", jurisdiction: "county" });
    });

    it("prompts for Cal/OSHA project permitting on potentially tall new structures and additions", () => {
      for (const type of ["new_construction", "addition", "demolition", "excavation"] as const) {
        const item = project("ca-dosh-permit", { projectTypes: [type] });
        expect(item?.kind).toBe("prompt");
        expect(item?.description).toContain("when complete");
      }
      expect(project("ca-dosh-permit", { projectTypes: ["electrical"] })).toBeUndefined();
      expect(
        project("ca-dosh-permit", {
          state: "NV",
          city: "Reno",
          county: "Washoe",
          projectTypes: ["new_construction"],
        }),
      ).toBeUndefined();
    });

    it("checks the federal asbestos facility scope instead of assuming every alteration requires a notice", () => {
      const item = project("asbestos-notification", {
        projectTypes: ["alteration"],
        buildingUse: "residential",
      });
      expect(item).toMatchObject({ kind: "prompt" });
      expect(item?.description).toContain("four or fewer units");
      expect(item?.description).toContain("grouped demolition");
    });

    it("checks paint-disturbance exemptions without telling exempt jobs to get certified", () => {
      const work = {
        projectTypes: ["alteration"],
        buildingYearBuilt: 1977,
        buildingUse: "child_care",
        disturbsPaint: true,
      } satisfies Partial<BusinessProfile>;
      const item = project("lead-safe", work);
      expect(item?.kind).toBe("prompt");
      expect(item?.description).toContain("6 square feet per interior room or 20 square feet outdoors");
      expect(item?.description).toContain("Window replacement");
      expect(project("lead-safe", { ...work, buildingYearBuilt: 1978 })).toBeUndefined();
      expect(project("lead-safe", { ...work, disturbsPaint: false })).toBeUndefined();
    });

    it("shows EPA firm renewal timing without inventing a certificate date", () => {
      const item = card("maintain EPA lead-safe firm certification");
      expect(item?.frequency).toBe("ongoing");
      expect(item?.deadline).toContain("90 days");
      expect(item?.description).toContain("five years");
      expect(
        buildCalendar(profile, { from: "2027-01-01", to: "2033-01-01" }).events.some((event) =>
          event.title.includes("maintain EPA lead-safe firm certification"),
        ),
      ).toBe(false);
    });

    it("correctly qualifies the LLC worker bond and excludes other entities", () => {
      const item = card("LLC employee/worker bond");
      expect(item?.description).toContain("does not apply while an existing license is officially inactive");
      expect(card("LLC employee/worker bond", { entityType: "sole_proprietorship" })).toBeUndefined();
    });

    it("shows the home improvement contract details, including who obtains permits", () => {
      const item = card("written home improvement contract");
      expect(item?.description).toContain("combined labor and materials");
      expect(item?.description).toContain("Identify who will obtain permits");
      expect(item?.description).toContain("qualifying bond exception");
    });

    it("shows the 10-working-day construction crew cadence only for employers", () => {
      expect(card("written construction Code of Safe Practices")?.description).toContain(
        "every 10 working days",
      );
      expect(card("written construction Code of Safe Practices", { employeeCount: 0 })).toBeUndefined();
    });

    it("distinguishes Cal/OSHA asbestos registration from temporary-worksite notice", () => {
      const item = card("Register with Cal/OSHA before removing asbestos");
      expect(item?.description).toContain("100 square feet");
      expect(item?.description).toContain("24 hours' notice");
      expect(item?.url).toContain("https://dir.ca.gov/Title8/341_9.html");
    });

    it("uses the stricter local construction debris standard when applicable", () => {
      const item = card("CALGreen and local construction debris");
      expect(item?.description).toContain("stricter local diversion standard");
      expect(item?.description).toContain("approved alternative compliance method");
    });
  });
}

{
  interface TestCase {
    key: string;
    title: string;
    description: string;
    source: string;
    profile: Partial<BusinessProfile>;
    activity: string | null;
  }
  const cases: TestCase[] = [
    {
      key: "ca-dig-notice",
      title: "Notify the 811 center at least two working days before digging",
      description:
        "If work involves excavation, delineate the work area and notify the regional 811 center at least two working days and no more than 14 calendar days ahead, not counting the notification date in the two working days. Check the operator responses before you start. Government Code sections 4216.2 and 4216.3 have separate emergency and agreement procedures.",
      source:
        "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=GOV&sectionNum=4216.2.",
      profile: {
        projectTypes: ["excavation"],
      },
      activity: null,
    },
    {
      key: "cslb-workers-compensation-classification",
      title: "Check the CSLB workers’ compensation filing for your license",
      description:
        "For active licenses, employers and licenses with a responsible managing employee generally need proof of workers’ compensation insurance or self-insurance. C-8, C-20, C-22, C-39 and C-61/D-49 generally need proof even without employees. Other eligible no-employee licensees file an exemption certification. CSLB has a separate printable exemption process, with home-state proof of coverage, for qualifying out-of-state licensees whose employees do not reside in California. Confirm eligibility before using it. Inactive licenses do not require these filings.",
      source: "https://www.cslb.ca.gov/Contractors/Maintain_License/Workers_Compensation.aspx",
      profile: {
        naics: "238220",
      },
      activity: null,
    },
    {
      key: "cal-osha-serious-incident-reporting",
      title: "Report covered serious incidents to Cal/OSHA",
      description:
        "Report a work-related death or qualifying serious injury or illness to Cal/OSHA immediately, within eight hours after you knew or should have known. Documented exigent circumstances can allow up to 24 hours after the incident. California now includes work-related silicosis and silica-related lung cancer. Where Title 8 section 5204 applies, also follow its report to both Cal/OSHA and Public Health within 24 hours of receiving information about a confirmed case. That separate report does not extend the immediate reporting deadline.",
      source: "https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260SB20",
      profile: {},
      activity: null,
    },
    {
      key: "dosh-annual-permit-job-notice",
      title: "Notify Cal/OSHA before work covered by an annual construction permit",
      description:
        "An annual permit does not replace the site notice. For work covered by the annual permit, notify the Cal/OSHA district office serving the job site at least 24 hours before the activity. Include the location and planned date and time. Section 341.1 lists the accepted delivery methods.",
      source: "https://www.dir.ca.gov/title8/341_1.html",
      profile: {
        activities: ["cal-osha-annual-construction-permit"],
      },
      activity: "cal-osha-annual-construction-permit",
    },
    {
      key: "dosh-small-asbestos-report-of-use",
      title: "Check Cal/OSHA’s Report of Use for smaller asbestos jobs",
      description:
        "When covered asbestos-related work is below 100 square feet and therefore exempt from registration, Cal/OSHA directs employers to file a Report of Use. Review the temporary-worksite notice rules as well; an exemption from registration is not an exemption from those reporting requirements.",
      source: "https://www.dir.ca.gov/dosh/ACRU/ACRUinfo.htm",
      profile: {
        activities: ["asbestos-work-below-registration-threshold"],
      },
      activity: "asbestos-work-below-registration-threshold",
    },
    {
      key: "dosh-construction-lead-prejob-notice",
      title: "Check Cal/OSHA’s pre-job notice for lead work",
      description:
        "If the job includes a lead trigger task under section 1532.1(d)(2), check the exemptions in subsection (p). For covered work, the nearest Cal/OSHA district office generally must receive the notice at least 24 hours before work starts; unforeseen urgent work has a separate telephone and written follow-up procedure. This notice is separate from EPA lead-safe certification.",
      source: "https://www.dir.ca.gov/title8/1532_1.html",
      profile: {
        activities: ["construction-lead-trigger-task"],
      },
      activity: "construction-lead-trigger-task",
    },
    {
      key: "dir-ready-mix-certified-payroll",
      title: "Send ready-mix public works payroll to both project parties",
      description:
        "For covered hauling or delivery of ready-mixed concrete to a public works project, give certified payroll with a time record certified by each driver to the party that engaged you and to the general contractor within five working days after the employee is paid. This is separate from required electronic certified payroll reporting to California DIR.",
      source: "https://www.dir.ca.gov/ConcreteDeliveryPrevailingWage/AB_219_Fact_Sheet.html",
      profile: {
        activities: ["public-works-ready-mix-delivery"],
      },
      activity: "public-works-ready-mix-delivery",
    },
    {
      key: "dosh-silica-training-attestation",
      title: "Submit Cal/OSHA’s annual artificial-stone training attestation",
      description:
        "Covered fabrication-shop employers must train employees who do high-exposure trigger tasks in accordance with section 5204. Starting July 1, 2026 and annually thereafter, file the written training attestation through Cal/OSHA’s electronic portal. This applies to covered shop fabrication and is not a blanket filing for on-site construction.",
      source: "https://www.dir.ca.gov/dosh/respiratory-silica-FAQ.html",
      profile: {
        activities: ["artificial-stone-high-exposure-fabrication"],
      },
      activity: "artificial-stone-high-exposure-fabrication",
    },
    {
      key: "ca-residential-framing-fall-protection",
      title: "Check California fall protection for residential-type framing",
      description:
        "For covered wood or light-gauge steel framing, California section 1716.2 sets fall protection requirements for specified framing tasks at six feet or more. Use the rule for the task and surface; alternative plans are allowed only under the conditions in the standard. Roof-deck framing is not the same as installing roofing materials.",
      source: "https://www.dir.ca.gov/title8/1716_2.html",
      profile: {
        activities: ["residential-type-framing"],
        projectTypes: ["new_construction"],
      },
      activity: "residential-type-framing",
    },
    {
      key: "ca-residential-roofing-fall-protection",
      title: "Check California fall protection for residential-type roofing",
      description:
        "Use California section 1731 for covered residential roof installation, removal or replacement. It specifies protection at a fall distance of six feet or more on slopes through 7:12 and protection regardless of height on steeper slopes. Roof-deck construction is excluded from this roofing rule; check the framing standard for that work.",
      source: "https://www.dir.ca.gov/title8/1731.html",
      profile: {
        projectTypes: ["roofing"],
        buildingUse: "residential",
      },
      activity: null,
    },
  ];
  const asOf = "2026-12-15";
  const range = { from: asOf, to: "2027-12-31" };
  const common: BusinessProfile = {
    state: "CA",
    city: "San Diego",
    county: "San Diego",
    entityType: "llc",
    employeeCount: 3,
  };
  it.each(cases)(
    "returns a verified source, timing, and correct scope for $key",
    ({ key, title, description, source, profile: extra, activity }) => {
      const profile = { ...common, ...extra };
      const read = (p: BusinessProfile) =>
        evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
      const item = read(profile);
      expect(item).toMatchObject({ description, jurisdiction: "state" });
      if (!item) {
        throw new Error("Missing rule");
      }
      expect(item.url).toContain(source);
      expect(item.nextDue).toBeUndefined();
      expect(read({ ...profile, state: "NV", city: "Las Vegas", county: "Clark" })).toBeUndefined();
      if (activity) {
        expect(read({ ...profile, activities: [] })).toBeUndefined();
      }
      if (key === "ca-residential-roofing-fall-protection") {
        expect(read({ ...profile, buildingUse: "commercial" })).toBeUndefined();
        expect(read({ ...profile, projectTypes: ["alteration"] })).toBeUndefined();
      }
      if (key.includes("fall-protection") || key === "dosh-silica-training-attestation") {
        expect(read({ ...profile, employeeCount: 0 })).toBeUndefined();
      }
      expect(planLaunch(profile, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
      expect(buildCalendar(profile, range).events.some((x) => x.title === title)).toBe(false);
    },
  );
}
