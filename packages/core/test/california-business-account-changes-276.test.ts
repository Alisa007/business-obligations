import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import cityData from "../data/cities/CA.json";
const rows = [
  {
    city: "Hayward",
    county: "Alameda",
    title: "Renew a Hayward business license",
    id: "business-license",
    addition:
      "If you no longer conduct any business in Hayward, use the city-linked portal’s close-account option rather than leaving the license open or filing a routine renewal.",
    spanish:
      "Renueve su licencia vigente en el portal de Hayward. El 1 de enero de 2027 entra en vigor la tabla de la Medida CC aprobada por los votantes. La ciudad indica un mínimo de $60 y tasas de $0.30 a $3.75 por cada $1,000 de ingresos brutos, según categoría y tramo. Use la tabla municipal aplicable, no la anterior. Si ya no realiza ninguna actividad comercial en Hayward, use la opción de cierre de cuenta del portal municipal en lugar de mantener abierta la licencia o presentar una renovación ordinaria.",
    url: "https://hayward.hdlgov.com/",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
    },
  },
  {
    city: "Encinitas",
    county: "San Diego",
    title: "Renew an Encinitas business registration before it expires",
    id: "local-licenses-renewal",
    addition:
      "If you stop operating in Encinitas, notify the city’s Business Registration Program. Closing a state permit or entity does not notify the city or close the local registration.",
    spanish:
      "Salvo disposición distinta, el código municipal indica que el certificado vence 365 días después de su emisión. Renuévelo antes de la fecha indicada en el portal municipal. Si ya venció, siga las instrucciones de nueva solicitud en vez de la ruta de renovación. Si deja de operar en Encinitas, avise al programa municipal de registro comercial. Cerrar un permiso o una entidad estatal no avisa a la ciudad ni cierra el registro local.",
    url: "https://www.encinitasca.gov/business/business-portal/manage-a-business/closing-your-business",
    schedule: {
      frequency: "ongoing",
    },
  },
  {
    city: "West Sacramento",
    county: "Yolo",
    title: "Obtain and renew a West Sacramento business license",
    id: "local-licenses",
    addition:
      "Use the city’s Change Form to correct existing account information. If ownership or the business location changes, file a new business license application instead of treating it as an ordinary amendment.",
    spanish:
      "Obtenga una licencia municipal para las actividades sujetas a ella. El plazo ordinario es de un año más lo que resta del trimestre calendario en el que se emite la licencia. Renuévela a más tardar en el vencimiento indicado; el plazo municipal de siete días para la multa no prorroga la licencia. Use el formulario municipal de cambios para corregir la información de una cuenta existente. Si cambia el titular o la ubicación del negocio, presente una solicitud nueva de licencia en lugar de tramitarlo como una modificación ordinaria.",
    url: "https://www.cityofwestsacramento.org/government/departments/community-development/business-licenses/business-license-applications/-fsiteid-1",
    schedule: {
      frequency: "ongoing",
    },
  },
  {
    city: "Mountain View",
    county: "Santa Clara",
    title: "Renew and pay the Mountain View business license tax",
    id: "business-license-renewal",
    addition:
      "When the business changes owner, name or location, the city requires a new business license and applicable approvals rather than an ordinary renewal.",
    spanish:
      "Las licencias suelen vencer el 31 de diciembre. El código fija el 1 de enero como fecha general del impuesto anual, pero exige presentar la renovación y pagar antes de que venza la licencia vigente. Siga las instrucciones municipales y no espere hasta enero si no se autoriza una fecha posterior. Si cambia el titular, el nombre o la ubicación del negocio, la ciudad exige una licencia comercial nueva y las aprobaciones aplicables, no una renovación ordinaria.",
    url: "https://www.mountainview.gov/our-city/departments/finance-and-administrative-services/billing/business-licenses",
    schedule: {
      frequency: "ongoing",
    },
  },
  {
    city: "Redwood City",
    county: "San Mateo",
    title: "Renew a Redwood City business license tax certificate",
    id: "local-licenses-renewal",
    addition:
      "If you stop conducting business in Redwood City, use Update/Close Now on the city’s licensing page and select the business closure option instead of renewing the tax certificate.",
    spanish:
      "La ciudad indica que sus licencias comerciales vencen el 30 de junio de cada año. Si seguirá operando, use el portal municipal de renovación y revise la fecha de pago para el nuevo período; el aviso de cortesía no fija el vencimiento. Si deja de operar en Redwood City, use la opción Actualizar o cerrar ahora de la página municipal de licencias y seleccione el cierre del negocio en lugar de renovar el certificado tributario.",
    url: "https://www.redwoodcity.org/departments/administrative-services/finance/taxes-assessments/business-licensing",
    schedule: {
      frequency: "ongoing",
    },
  },
  {
    city: "Alameda",
    county: "Alameda",
    title: "Renew the City of Alameda business license",
    id: "business-license-renewal",
    addition:
      "If you no longer conduct business in the city, ask Alameda’s business-license staff to close the account. The city warns that failing to notify staff can result in additional tax, interest or penalties.",
    spanish:
      "Las licencias van del 1 de julio al 30 de junio y se renuevan cada año; la información actualizada y las cuotas vencen el 31 de julio. Si ya no opera en la ciudad, pida al personal de licencias comerciales de Alameda que cierre la cuenta. La ciudad advierte que no avisar puede generar impuestos adicionales, intereses o multas.",
    url: "https://www.alamedaca.gov/Departments/Finance/Business-License",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=7;BYMONTHDAY=31",
    },
  },
  {
    city: "Emeryville",
    county: "Alameda",
    title: "Obtain and renew an Emeryville business license",
    id: "business-license",
    addition:
      "If the business is closed or you are no longer the owner of record, notify Emeryville Business Support. The city’s current FAQ also directs businesses to the portal to close a license.",
    spanish:
      "Obtenga una licencia municipal para cada establecimiento y renuévela antes de que venza. A partir del 1 de enero de 2027 use las tasas de la Medida BB aprobada por los votantes para su categoría. La ciudad calcula el impuesto de 2027 con los ingresos brutos de 2026, sujeto a sus reglas sobre costos operativos y exenciones. Si el negocio cerró o ya no figura como titular, avise al servicio de apoyo comercial de Emeryville. Las preguntas frecuentes vigentes también indican que puede cerrar la licencia en el portal municipal.",
    url: "https://www.emeryville.org/files/assets/city/v/1/finance/documents/business-license-faqs-updated_-march-2026.pdf",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
    },
  },
  {
    city: "San Rafael",
    county: "Marin",
    title: "Check San Rafael’s renewal or new-application process",
    id: "local-licenses",
    addition:
      "If you have stopped doing business in San Rafael, use Close your business license in the city portal. This is a separate action from renewing the license or applying for a new one after a move or ownership change.",
    spanish:
      "Obtenga una licencia municipal y, para una dirección en San Rafael, consiga la aprobación de zonificación antes de solicitarla. Use el portal de renovación solo para renovar la licencia existente: un cambio de propietario o traslado a otra dirección dentro de la ciudad exige una solicitud nueva. Consulte el vencimiento de su certificado. Si dejó de operar en San Rafael, use la opción de cerrar la licencia comercial en el portal municipal. Es un trámite distinto de renovar o de solicitar una licencia nueva por traslado o cambio de titular.",
    url: "https://elicense.cityofsanrafael.org/",
    schedule: {
      frequency: "ongoing",
    },
  },
  {
    city: "Walnut Creek",
    county: "Contra Costa",
    title: "Obtain and renew the Walnut Creek Business License Tax Certificate",
    id: "local-licenses",
    addition:
      "If operations end, use the city’s online license closure path and report the closure date in writing to the Business License Division. The municipal code requires written notice of business changes, including closure.",
    spanish:
      "Obtenga una licencia municipal antes de operar en Walnut Creek, incluso si su negocio tiene sede fuera de la ciudad. La licencia anual ordinaria vence el 30 de junio y tanto la solicitud de renovación como el impuesto deben presentarse el 1 de julio. Para licencias especiales, verifique el vencimiento que figura en el certificado. Si cesan las operaciones, use el trámite municipal de cierre en línea y comunique por escrito la fecha de cierre a la División de Licencias Comerciales. El código exige aviso escrito de los cambios del negocio, incluido el cierre.",
    url: "https://www.walnutcreekca.gov/business/business-licenses/frequently-asked-questions",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=7;BYMONTHDAY=1",
    },
  },
  {
    city: "Napa",
    county: "Napa",
    title: "Check Napa’s business license tax schedule",
    id: "local-licenses",
    addition:
      "If you stop operating in Napa, use Close a Business License in the city-linked business-license portal. This is separate from paying an existing balance or renewing the license.",
    spanish:
      "Obtenga una licencia municipal. Las licencias anuales de tarifa fija se pagan el 1 de enero. En las basadas en ingresos brutos, el 15 de febrero es la fecha de mora, no una fecha de renovación general. Los calendarios trimestrales también difieren. Si deja de operar en Napa, use la opción de cierre de licencia en el portal vinculado por la ciudad. Este trámite es distinto de pagar un saldo o renovar la licencia.",
    url: "https://napa.hdlgov.com/Home/Home/BusinessLicense",
    schedule: {
      frequency: "ongoing",
    },
  },
] as const;
it.each(rows)("preserves $city renewal cadence and includes the official account change route", (r) => {
  const asOf = "2026-12-15";
  const p: BusinessProfile = { state: "CA", city: r.city, county: r.county, entityType: "llc" };
  const matches = evaluate({ ...p, isFormed: true }, { asOf }).items.filter((x) => x.title === r.title);
  expect(matches).toHaveLength(1);
  const item = matches[0];
  expect(item?.description).toContain(r.addition);
  expect(item?.jurisdiction).toBe("city");
  expect(item?.url).toContain(r.url);
  expect(localizeText(item?.description ?? "", es)).toBe(r.spanish);
  const group = cityData.find((x) => x.name === r.city);
  expect(group?.items?.find((x) => "id" in x && x.id === r.id)?.schedule).toEqual(r.schedule);
  const other = evaluate({ ...p, city: "Sacramento", county: "Sacramento", isFormed: true }, { asOf });
  expect(other.items.some((x) => x.title === r.title)).toBe(false);
  const start = planLaunch(p, { startDate: asOf }).steps.find((x) => x.item.title === r.title);
  if (start) {
    expect(start.item.description).toContain(r.addition);
  }
  const cal = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" });
  expect(toICS(cal.events)).not.toMatch(/SUMMARY:.*(?:[Cc]losing|[Cc]losure|[Oo]ut of [Bb]usiness)/u);
});
