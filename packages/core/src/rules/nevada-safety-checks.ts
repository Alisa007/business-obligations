import { evaluationDate } from "../changes";
import type { ItemDraft, ResolvedProfile, Rule } from "../types";

const checks = {
  general: {
    title: "Check Nevada workplace safety responsibility",
    description:
      "Employers covered by Nevada OSHA must assign at least one person to oversee occupational safety and health and address recognized hazards that could cause death or serious harm. This applies even to small employers and includes recognized heat hazards, not only outdoor work or a particular air temperature. Post the Division’s workplace notices. Nevada OSHA jurisdiction generally excludes household domestic service, driving on public highways and working conditions regulated under applicable federal mine or railroad safety laws; check actual work conditions rather than the industry name alone.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec375",
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec315",
      "https://www.dir.nv.gov/siteassets/osha/Employee_Rights_and_Responsibilities__English__-_9-26-24.pdf",
    ],
  },
  "written-program": {
    title: "Check Nevada written workplace safety program",
    description:
      "A Nevada OSHA-covered employer with more than 10 employees must generally establish a written safety program; NRS 618.383 also covers certain employers with employees engaged in manufacturing explosives regardless of headcount, but excludes treating the mining industry as such a manufacturer for this section. Employers entering Nevada business after May 18, 1994 generally establish it within 60 days after hiring their eleventh Nevada employee, then carry out its requirements within 90 days of establishment. Document management and worker responsibilities, identification and control of hazards, training, investigation and corrective action after accidents, and compliance procedures. Make the program understandable to employees in language and format; a different equivalent program requires Administrator approval.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec383",
      "https://www.leg.state.nv.us/Division/Legal/LawLibrary/NAC/NAC-618.html#NAC618Sec538",
      "https://www.leg.state.nv.us/Division/Legal/LawLibrary/NAC/NAC-618.html#NAC618Sec540",
    ],
  },
  committee: {
    title: "Check Nevada employee safety committee",
    description:
      "Generally an employer with more than 25 employees must establish a safety committee as part of the written safety program; NRS 618.383 also requires a committee for employers covered by its special manufacturing exception irrespective of headcount. Include employee representatives; where a union represents the employees, the employees select their representatives rather than management appointing them. Pay employee representatives their usual work compensation during committee duties, including meetings and authorized inspections. For employers with more than 25 employees, document how members are selected, the committee’s purpose and duties, and meeting frequency in the safety program.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec383",
      "https://www.leg.state.nv.us/Division/Legal/LawLibrary/NAC/NAC-618.html#NAC618Sec540",
    ],
  },
  "training-records": {
    title: "Check Nevada employee safety training and program records",
    description:
      "Provide appropriate safety training before assigning work, in a language and format workers can understand. If required to maintain a written safety program, provide the program’s specified training and workplace-specific safety instruction to temporary employment service workers before work at each site or as soon as possible thereafter. Keep written training attendance records and, if a committee is required, its meeting attendance and health and safety issues for three years, available to the Division on request. Separate industry-specific OSHA training duties may also apply.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec383",
      "https://www.leg.state.nv.us/Division/Legal/LawLibrary/NAC/NAC-618.html#NAC618Sec540",
      "https://www.leg.state.nv.us/Division/Legal/LawLibrary/NAC/NAC-618.html#NAC618Sec542",
      "https://www.dir.nv.gov/siteassets/osha/Employee_Rights_and_Responsibilities__English__-_9-26-24.pdf",
    ],
  },
  onboarding: {
    title: "Give Nevada employees signed workplace safety rights information",
    description:
      "When hiring, a Nevada OSHA-covered employer provides the employee with the required workplace safety rights and responsibilities document or corresponding video. Both employer and employee sign the document or acknowledgment of video receipt and place it in the personnel file. Paper and electronic signatures are accepted. Use material conforming to the Division’s SCATS Form IE 0-302 or its safety video; the Division publishes English and Spanish versions. This is separate from the poster and is not part of an employment contract.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec376",
      "https://www.leg.state.nv.us/Division/Legal/LawLibrary/NAC/NAC-618.html#NAC618Sec544",
      "https://www.dir.nv.gov/siteassets/osha/Employee_Rights_and_Responsibilities__English__-_9-26-24.pdf",
    ],
  },
  "heat-analysis": {
    title: "Check Nevada written heat job hazard analysis",
    description:
      "If required to maintain a written safety program, assess nonexempt jobs for actual heat illness hazards under Nevada’s adopted heat rule, indoors and outdoors. Prepare a written analysis before employees first undertake a task; review and revise as necessary when the task materially changes, not automatically every year. List job classifications where most workers have occupational heat exposure for more than 30 minutes within any 60-minute period, excluding breaks, and related tasks or procedures where exposure may occur. Assess conditions before considering access to water, rest or shade. Actual exposure depends on job conditions, not a fixed temperature trigger. Effective indoor climate control can exempt the specific analysis requirement; general recognized-hazard protection still applies.",
    url: [
      "https://www.leg.state.nv.us/Register/2024Register/R131-24AP.pdf",
      "https://www.dir.nv.gov/siteassets/osha/guidance/2026-05-21__Updated_Heat_Illness_Prevention_Guidance.pdf",
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec383",
    ],
  },
  "heat-program": {
    title: "Check Nevada hazard-specific heat program and designated person",
    description:
      "For a nonexempt employer required to maintain a written safety program, if the job hazard analysis identifies possible occupational heat illness exposure, designate an authorized person to carry out the heat program and emergency responsibilities. Include potable water, a rest break for an employee with heat illness signs or symptoms, cooling, practical monitoring, identification and mitigation of added heat or humidity from work processes, training and emergency response procedures. Monitoring during loading or unloading a vehicle operating on Nevada public highways is excepted from the specific monitoring requirement. The designated person or designee must monitor a worker showing possible heat illness, be authorized to contact emergency medical services when required, promptly provide information needed for responders to reach the worker, and ensure responder access when necessary and appropriate. Measures must reasonably mitigate the identified risks; do not infer exposure merely from industry or weather.",
    url: [
      "https://www.leg.state.nv.us/Register/2024Register/R131-24AP.pdf",
      "https://www.dir.nv.gov/siteassets/osha/guidance/2026-05-21__Updated_Heat_Illness_Prevention_Guidance.pdf",
    ],
  },
  "heat-training": {
    title: "Check Nevada heat illness training for identified workers",
    description:
      "For work subject to the specific heat regulation, train each employee in the job classifications identified by the heat hazard analysis. Teach recognition of heat illness hazards and the workplace procedures that minimize them before workers perform their duties; supervisors also require training if their classification is identified. The May 2026 Nevada OSHA guidance recommends annual refresher training as best practice, but the regulation does not prescribe annual retraining. Ensure training is understandable and effective.",
    url: [
      "https://www.leg.state.nv.us/Register/2024Register/R131-24AP.pdf",
      "https://www.dir.nv.gov/siteassets/osha/guidance/2026-05-21__Updated_Heat_Illness_Prevention_Guidance.pdf",
      "https://www.leg.state.nv.us/Division/Legal/LawLibrary/NAC/NAC-618.html#NAC618Sec540",
    ],
  },
  "heat-climate": {
    title: "Check Nevada indoor climate-control heat exemption",
    description:
      "The adopted heat rule exempts workers in effective indoor climate-controlled environments from sections 5–8, not the general duty to protect workers. For employers subject to the specific rule, if the climate system fails or does not sufficiently address the heat hazard, make a good-faith effort to restore effective climate control as soon as practicable and implement interim protection. Nevada OSHA’s May 2026 guidance explains that even a functioning but inadequate system in a kitchen or warehouse requires hazard protection, but sections 5–8 are not mandatory in that situation; following them to document measures is recommended. Do not treat installed air conditioning as proof of effective control. Employers generally exempt from the specific rule because of size must still address recognized hazards.",
    url: [
      "https://www.leg.state.nv.us/Register/2024Register/R131-24AP.pdf",
      "https://www.dir.nv.gov/siteassets/osha/guidance/2026-05-21__Updated_Heat_Illness_Prevention_Guidance.pdf",
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec375",
    ],
  },
  incident: {
    title: "Check Nevada serious workplace accident reporting",
    description:
      "If a Nevada employer learns of a fatal accident or motor vehicle crash in the course of employment, report it orally to the nearest Division office within eight hours. Report an inpatient hospitalization, amputation or loss of an eye resulting from such an event within 24 hours. NRS 618.378 measures the reporting period from the accident or crash being reported to any employer agent or employee; the agency guidance directs employers to report after learning of the reportable outcome. Do not delay reporting to gather missing details. Provide employer and contact, location and time, affected employee information and brief account of what occurred. This is separate from workers’ compensation claims and routine injury logs.",
    url: [
      "https://www.leg.state.nv.us/NRS/NRS-618.html#NRS618Sec378",
      "https://www.dir.nv.gov/osha/report-an-accident-or-fatality/",
    ],
  },
} as const;

type Check = keyof typeof checks;
const has = (p: ResolvedProfile, role: string): boolean => p.activities?.includes(role) === true;
const workers = (p: ResolvedProfile): number => p.presence.find((x) => x.state === "NV")?.employeeCount ?? 0;
const employerRoles = [
  "nv-osha-covered-workplace",
  "nv-safety-program-required",
  "nv-safety-committee-required",
  "nv-safety-temp-staff",
  "nv-heat-nonclimate-exposed-work",
  "nv-heat-climate-controlled-work",
  "nv-heat-climate-inadequate-work",
  "nv-heat-climate-outage-work",
];

export const nevadaSafetyChecks: Rule = {
  id: "nv.safety-checks",
  description: "Nevada workplace safety program, onboarding, incident and heat prevention eligibility checks",
  inputs: ["state", "multistate", "employeeCount", "activities"],
  when: (p) =>
    workers(p) > 0 || employerRoles.some((r) => has(p, r)) || has(p, "nv-serious-workplace-incident"),
  items: (p) => {
    const n = workers(p);
    const employer = n > 0 || employerRoles.some((r) => has(p, r));
    const covered = employer && !has(p, "nv-osha-excluded-work-only");
    const committee = covered && (n > 25 || has(p, "nv-safety-committee-required"));
    const program = covered && (n > 10 || has(p, "nv-safety-program-required") || committee);
    const exposure = has(p, "nv-heat-nonclimate-exposed-work");
    const climateWork = [
      "nv-heat-climate-controlled-work",
      "nv-heat-climate-inadequate-work",
      "nv-heat-climate-outage-work",
    ].some((r) => has(p, r));
    const date = evaluationDate() ?? "2027-01-02";
    const heatRule = date >= "2024-11-15";
    const newestGuidance = date >= "2026-05-21";
    const rows: Check[] = [];
    if (covered) {
      rows.push("general", "training-records", "onboarding");
    }
    if (program) {
      rows.push("written-program");
    }
    if (committee) {
      rows.push("committee");
    }
    // Climate-controlled work has its own conditional protection requirement. A separate
    // affirmative non-climate-exposure fact allows both types of work on a mixed jobsite.
    if (program && heatRule && (!climateWork || exposure)) {
      rows.push("heat-analysis");
      if (exposure) {
        rows.push("heat-program", "heat-training");
      }
    }
    if (covered && heatRule && climateWork) {
      rows.push("heat-climate");
    }
    // NRS 618.378 separately reaches employment-related motor vehicle crashes.
    if (employer || has(p, "nv-serious-workplace-incident")) {
      rows.push("incident");
    }
    return rows.map((key): ItemDraft => {
      const row = checks[key];
      const url = row.url.filter((u) => newestGuidance || !u.includes("2026-05-21__Updated_Heat_Illness"));
      const description = newestGuidance
        ? row.description
        : key === "heat-training"
          ? row.description.replace(
              "The May 2026 Nevada OSHA guidance recommends annual refresher training as best practice, but the regulation does not prescribe annual retraining.",
              "The regulation does not prescribe annual retraining.",
            )
          : key === "heat-climate"
            ? row.description.replace(
                "Nevada OSHA’s May 2026 guidance explains that even a functioning but inadequate system in a kitchen or warehouse requires hazard protection, but sections 5–8 are not mandatory in that situation; following them to document measures is recommended. ",
                "",
              )
            : row.description;
      return {
        key,
        title: row.title,
        description,
        category: key === "incident" ? "filing" : "recordkeeping",
        jurisdiction: "state",
        state: "NV",
        authority: "Nevada OSHA",
        reason: "Check the Nevada workplace, employee count and actual exposure",
        url,
        provenance: { confidence: "checked", checkedOn: "2027-01-02", sources: url },
        kind: "prompt",
        verificationLevel: "requirement",
        frequency: key === "incident" || key === "onboarding" ? "per_event" : "ongoing",
      };
    });
  },
};
