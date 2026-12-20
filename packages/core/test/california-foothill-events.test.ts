
import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  {
    "city": "Twentynine Palms",
    "title": "Check Twentynine Palms temporary event permit",
    "esTitle": "Verifique el permiso de evento temporal de Twentynine Palms",
    "description": "For covered temporary events such as outdoor fairs or markets, check Planning’s Temporary Use Permit through CitizenServe. Park reservations, street approvals, and applicable fire and food permits are separate.",
    "esDescription": "Para ferias, mercados u otros eventos temporales sujetos a permiso, consulte el permiso de uso temporal de Planeación en CitizenServe. Las reservas de parques y los permisos de vía pública, bomberos y alimentos son trámites separados.",
    "urls": [
      "https://www.ci.twentynine-palms.ca.us/vertical/sites/%7BAE145833-008D-4FBA-AEC7-7D0EBD90E334%7D/uploads/UPDATED_Event_Planning__Permitting_Workshop_Handout.pdf"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Loma Linda",
    "title": "Check Loma Linda temporary event permit",
    "esTitle": "Verifique el permiso de evento temporal de Loma Linda",
    "description": "Submit a Special Event Application at least 30 calendar days before a covered temporary event using a public facility in a specialized or exclusive way, or held on commercial, institutional or industrial property.",
    "esDescription": "Presente la solicitud de evento especial al menos 30 días naturales antes de un evento temporal sujeto a permiso que haga un uso especializado o exclusivo de una instalación pública o se celebre en propiedad comercial, institucional o industrial.",
    "urls": [
      "https://www.lomalinda-ca.gov/common/pages/DisplayFile.aspx?itemId=7868954#page=5"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Highland",
    "title": "Check Highland special event permit",
    "esTitle": "Verifique el permiso de evento especial de Highland",
    "description": "Ask Planning about a permit for covered short-term events on private or public property. Events expected to accommodate 2,500 or more people at one time require a City Council hearing and approval.",
    "esDescription": "Consulte a Planeación sobre el permiso para eventos de corta duración sujetos a permiso en propiedad privada o pública. Si se esperan 2,500 personas o más a la vez, se requiere audiencia y aprobación del Concejo Municipal.",
    "urls": [
      "https://ecode360.com/48779836"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Grand Terrace",
    "title": "Check Grand Terrace special event permit",
    "esTitle": "Verifique el permiso de evento especial de Grand Terrace",
    "description": "For special events covered by Chapter 8.50, file at least 30 days before the event for 50 or fewer participants, or 60 days ahead for more than 50. Check exceptions and separate timetables, including for hikes.",
    "esDescription": "Para eventos cubiertos por el capítulo 8.50, presente la solicitud al menos 30 días antes si hay hasta 50 participantes, o 60 días antes si hay más de 50. Verifique las excepciones y los plazos especiales, incluidos los de caminatas.",
    "urls": [
      "https://mcclibraryfunctions.azurewebsites.us/api/ordinanceDownload/16374/1169757/pdf#page=9"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Montclair",
    "title": "Check Montclair special outdoor event permit",
    "esTitle": "Verifique el permiso de evento especial al aire libre de Montclair",
    "description": "Civic, cultural, charitable or religious organizations planning covered temporary outdoor events must get approval from Community Development. A commercial promotional sale uses a different route.",
    "esDescription": "Las organizaciones cívicas, culturales, benéficas o religiosas que organicen eventos temporales al aire libre sujetos a permiso deben obtener aprobación de Desarrollo Comunitario. Las ventas promocionales comerciales tienen otro trámite.",
    "urls": [
      "https://storage.googleapis.com/proudcity/montclairca/uploads/2021/03/SpecialOutdoorEvent.pdf#page=1"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Chino",
    "title": "Check Chino special event permit",
    "esTitle": "Verifique el permiso de evento especial de Chino",
    "description": "Use the online permit center for covered events. Plan for at least 60 days; covered events of at least three consecutive days excluding setup and cleanup, or at least 5,000 attendees per day, require at least 90 days. A vendor permit is separate.",
    "esDescription": "Use el portal municipal de permisos para los eventos sujetos a permiso. Prevea al menos 60 días; si el evento dura tres días consecutivos o más sin contar montaje y limpieza, o reúne al menos 5,000 asistentes al día, se requieren al menos 90 días. El permiso de vendedor es distinto.",
    "urls": [
      "https://www.cityofchino.org/1698/Special-Event-Permit",
      "https://www.cityofchino.org/DocumentCenter/View/6917/O2025-008#page=5"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Chino Hills",
    "title": "Check Chino Hills special event permit",
    "esTitle": "Verifique el permiso de evento especial de Chino Hills",
    "description": "For covered temporary use of property for fairs, carnivals or similar events, submit the special event application 30 to 180 days before the event. This is separate from permanent venue approval.",
    "esDescription": "Para usos temporales de propiedad sujetos a permiso, como ferias o carnavales, presente la solicitud de evento especial entre 30 y 180 días antes. Es un trámite distinto de la aprobación de un recinto permanente.",
    "urls": [
      "https://www.chinohills.org/DocumentCenter/View/2540/Special-Events?bidId=#page=5"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Upland",
    "title": "Check Upland special event permit",
    "esTitle": "Verifique el permiso de evento especial de Upland",
    "description": "Planning’s application requires filing 45 days before covered minor, major or other events, and 14 days for listed seasonal events such as pumpkin patches. Ask Recreation separately about park use.",
    "esDescription": "Planeación exige presentar la solicitud 45 días antes de los eventos menores, mayores u otros sujetos a permiso, y 14 días antes para los eventos estacionales indicados, como los puestos de calabazas. Consulte a Recreación para usar parques.",
    "urls": [
      "https://www.uplandca.gov/Documents/Development%20Services/Planning/Planning%20Forms_Fees_Applications/Special%20Event%20Application_2026.pdf?t=202605111718280#page=1"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Ontario",
    "title": "Check Ontario temporary event permit",
    "esTitle": "Verifique el permiso de evento temporal de Ontario",
    "description": "Check Planning’s Administrative Use Permit for covered temporary events. For covered amusement, sporting, Ontario Mills or City-property events, file at least 30 days ahead and obtain approvals and pay fees at least 10 days ahead. Ask Recreation about City recreation facilities.",
    "esDescription": "Consulte el permiso de uso administrativo de Planeación para eventos temporales sujetos a permiso. Para eventos cubiertos de entretenimiento, deportivos, en Ontario Mills o en propiedad municipal, presente la solicitud al menos 30 días antes y consiga las aprobaciones y pague las tasas al menos 10 días antes. Consulte a Recreación sobre sus instalaciones.",
    "urls": [
      "https://content.ontarioca.gov/sites/default/files/2026-09/FILLABLE%20FORM_Application_Admin%20Use%20Permit%20-%20Temporary%20Uses%2C%20Activities%20%26%20Facilities_Rev%209.21.2026.pdf#page=5"
    ],
    "activity": "event-organizer"
  },
  {
    "city": "Twentynine Palms",
    "title": "Check Twentynine Palms ancillary live entertainment license",
    "esTitle": "Verifique la licencia de entretenimiento en vivo complementario de Twentynine Palms",
    "description": "For ongoing live entertainment ancillary to an existing commercial or industrial use, check the city license under §19.101.032. Renew annually if required. Verify listed exemptions; one-time or seasonal special events follow Chapter 19.34 instead.",
    "esDescription": "Para entretenimiento en vivo continuo como actividad complementaria de un uso comercial o industrial existente, consulte la licencia municipal del §19.101.032. Renuévela cada año si corresponde. Revise las exenciones; los eventos especiales únicos o estacionales se rigen por el capítulo 19.34.",
    "urls": [
      "https://mcclibraryfunctions.azurewebsites.us/api/ordinanceDownload/16665/1414591/pdf#page=5"
    ],
    "activity": "public-entertainment"
  }
]as const;
const asOf = "2026-12-20";

it.each(cases)("finds $title in $city", (fixture) => {
  const input: BusinessProfile = {
    state: "CA", county: "San Bernardino", city: fixture.city, entityType: "llc",
    isFormed: true, inUnincorporatedArea: false, activities: [fixture.activity],
  };
  const plan = evaluate(input, { asOf });
  const item = plan.items.find((i) => i.title === fixture.title);
  expect(item).toMatchObject({
    title: fixture.title, jurisdiction: "city", kind: "prompt",
    description: fixture.description, url: expect.arrayContaining([...fixture.urls]),
  });
  expect(localize(plan, es).items.find((i) => i.id === item?.id)).toMatchObject({
    title: fixture.esTitle, description: fixture.esDescription,
  });
  const different: BusinessProfile["activities"] = fixture.activity === "public-entertainment"
    ? ["event-organizer"] : ["public-entertainment"];
  const variants: BusinessProfile[] = [
    { ...input, activities: [] }, { ...input, activities: ["sidewalk-vending"] },
    { ...input, activities: different }, { ...input, inUnincorporatedArea: true },
    { ...input, city: "Apple Valley" },
  ];
  for (const profile of variants) {
    expect(evaluate(profile, { asOf }).items.some((i) => i.title === fixture.title)).toBe(false);
  }
  const { events } = buildCalendar(input, { from: asOf, to: "2027-12-31" });
  expect(events.some((i) => i.title === fixture.title)).toBe(false);
  expect(toICS(events)).not.toContain(fixture.title);
});
