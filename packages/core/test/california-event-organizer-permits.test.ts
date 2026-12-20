import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-19";
const cases = [
  [
    "Yolo",
    "Woodland",
    "Woodland event notice or permit",
    "Aviso o permiso de evento en Woodland",
    "Some Category One events need notice rather than a permit. The city asks for filings at least 60 days ahead.",
    "https://www.cityofwoodland.gov/1079/Special-Events-Committee",
  ],
  [
    "Yolo",
    "Davis",
    "Davis park event permit",
    "Permiso de evento en parques de Davis",
    "Apply 60 days to one year ahead for special events in city parks, greenbelts or pavilions, not ordinary picnics or field rentals.",
    "https://www.cityofdavis.org/city-hall/parks-and-community-services/rentals-facilities-fields-and-parks/special-events",
  ],
  [
    "Yolo",
    "West Sacramento",
    "West Sacramento event permit",
    "Permiso de evento en West Sacramento",
    "File 30, 60 or 180 days ahead for covered events in categories I, II or III, respectively. Check code exceptions.",
    "https://ecode360.com/43202091",
  ],
  [
    "Yolo",
    "Winters",
    "Winters event and street closure",
    "Evento y cierre de calles en Winters",
    "Apply to the city for a covered event on its property. Get a separate permit to close a street.",
    "https://www.cityofwinters.org/FormCenter/Recreation-8/SPECIAL-EVENTS-PERMIT-104",
  ],
  [
    "El Dorado",
    "Placerville",
    "Placerville street or lot event permit",
    "Permiso de evento en calles o estacionamientos de Placerville",
    "Apply to the Police Chief 30 to 60 days ahead for non-parade events on city streets or in city lots.",
    "https://codelibrary.amlegal.com/codes/placervilleca/latest/placerville_ca/0-0-0-2581",
  ],
  [
    "San Joaquin",
    "Tracy",
    "Tracy public event permit",
    "Permiso de evento público en Tracy",
    "For city parks, facilities or rights-of-way: check the permit for 50 or more people, publicity, city services or amplified sound.",
    "https://www.cityoftracy.org/Departments/Parks-Recreation-Community-Services/Parks-Picnic-Facility-Rentals",
  ],
  [
    "Santa Cruz",
    "Watsonville",
    "Watsonville event permit",
    "Permiso de evento en Watsonville",
    "Check the permit for events open to the public, on city property, with entertainment or amplified sound, or involving parades or traffic impacts.",
    "https://watsonville.gov/1856/Special-Event-Permits",
  ],
  [
    "Sacramento",
    "Folsom",
    "Folsom city property event permit",
    "Permiso de evento en propiedad municipal de Folsom",
    "Apply to Public Works 60 days to 12 months ahead for city-property events affecting streets, paths or parks or requiring safety services.",
    "https://www.folsom.ca.us/residents/special-event-permits",
  ],
  [
    "Solano",
    "Dixon",
    "Dixon special event or closure permit",
    "Permiso para eventos o cierres en Dixon",
    "Dixon requires applications 45 days before special events, 14 before block parties and 120 before Highway 113 closures.",
    "https://www.cityofdixon.us/media/Events/City%20of%20Dixon%20Event%20Permit%20Application.pdf",
  ],
  [
    "Solano",
    "Vacaville",
    "Vacaville event or temporary use permit",
    "Permiso de evento o uso temporal en Vacaville",
    "Use the city events portal. Concerts on private property and tent sales require a temporary use permit.",
    "https://www.cityofvacaville.gov/government/parks-and-recreation/facilities/special-event-planning?locale=en",
  ],
] as const;

it.each(cases)(
  "checks the event organizer path in %s County, %s",
  (county, city, title, translated, description, url) => {
    const input: BusinessProfile = {
      state: "CA",
      county,
      city,
      entityType: "llc",
      isFormed: true,
      inUnincorporatedArea: false,
      activities: ["event-organizer"],
    };
    const plan = evaluate(input, { asOf });
    const item = plan.items.find((i) => i.title === title);
    expect(item).toMatchObject({ title, description, jurisdiction: "city", kind: "prompt" });
    expect(item?.url).toContain(url);
    expect(localize(plan, es).items.find((i) => i.id === item?.id)?.title).toBe(translated);
    for (const other of [
      { ...input, activities: ["sidewalk-vending"] as BusinessProfile["activities"] },
      { ...input, inUnincorporatedArea: true },
    ]) {
      expect(evaluate(other, { asOf }).items.some((i) => i.title === title)).toBe(false);
    }
    expect(buildCalendar(input, { from: asOf, to: "2027-12-31" }).events.some((i) => i.title === title)).toBe(
      false,
    );
  },
);
