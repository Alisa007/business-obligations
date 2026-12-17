import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import cityData from "../data/cities/CA.json";
const rows = [
  {
    city: "Orange",
    county: "Orange",
    title: "Renew Orange business license",
    id: "business-license",
    addition:
      "A change of owner requires a new application. Confirm the correct process with Finance if only the federal tax ID changes. If the same owner moves the business, check whether the existing license can be amended for the new location.",
    spanish:
      "Las licencias se renuevan al cumplir 12 meses. Después del vencimiento hay un mes antes de la multa del 25 %, y a los tres meses se agrega un cargo de $50. Un cambio de titular requiere una solicitud nueva. Si solo cambia la identificación fiscal federal, confirme el trámite con Finanzas. Si el mismo titular traslada el negocio, consulte si puede modificar la licencia para la nueva ubicación.",
    url: "https://www.cityoforange.org/our-city/departments/finance/business-license-information/faqs",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
      text: "One month after the anniversary expiration",
    },
  },
  {
    city: "Irvine",
    county: "Orange",
    title: "Renew Irvine business license",
    id: "business-license",
    addition:
      "Irvine’s business-license change form directs businesses with a changed federal employer identification number to file a new business license application instead of using the routine change form.",
    spanish:
      "Las licencias suelen durar 12 meses desde el primer día del mes de solicitud. Renueve antes de la fecha impresa de vencimiento. La multa se aplica 60 días después del vencimiento; esa fecha no es el plazo de renovación. Si cambia el número de identificación patronal federal, el formulario de Irvine indica que se presente una solicitud nueva de licencia en lugar del formulario habitual de cambios.",
    url: "https://www.cityofirvine.gov/formdirectory/community-development/business-license-change-form",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
      text: "Renew by the expiration date on the license",
    },
  },
  {
    city: "Pasadena",
    county: "Los Angeles",
    title: "Obtain and renew the Pasadena business license tax",
    id: "business-license",
    addition:
      "A Pasadena business tax permit does not transfer to a new owner. If the same business moves to another location, Finance requires a new application and approvals from the appropriate city departments for that location.",
    spanish:
      "Obtenga la licencia comercial y pague la tarifa antes de operar. El año de licencia y la renovación dependen de la clasificación; use la fecha de vencimiento impresa en vez del aniversario de emisión. El impuesto también depende de la clasificación. El permiso de impuesto comercial no se transfiere a un nuevo titular. Si el mismo negocio cambia de sede, Finanzas exige una solicitud nueva y las aprobaciones municipales correspondientes para ese lugar.",
    url: "https://www.cityofpasadena.net/finance/licenses/business-licenses/",
    schedule: {
      frequency: "ongoing",
    },
  },
  {
    city: "Anaheim",
    county: "Orange",
    title: "Obtain and renew an Anaheim business tax certificate",
    id: "business-tax-certificate",
    addition:
      "Do not renew the former owner’s license after a transfer of ownership. Anaheim’s Business License Office directs a change of ownership to a new application; check its current instructions for the type of business.",
    spanish:
      "Solicite la licencia municipal o certificado tributario cuando corresponda. Para apartamentos, la ciudad lo exige para cinco o más viviendas alquiladas contando los inmuebles de Anaheim en conjunto; otras actividades pueden requerirlo por separado. Vale por un año; renueve antes del vencimiento aunque no reciba aviso. Revise los cargos y multas vigentes. No renueve el certificado del titular anterior tras un cambio de propietario: la Oficina de Licencias dirige el cambio a una solicitud nueva según el tipo de negocio.",
    url: "https://www.anaheim.net/495/Business-License-FAQs",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
      text: "If a certificate is required, obtain it before opening and renew before it expires",
    },
  },
  {
    city: "Santa Clara",
    county: "Santa Clara",
    title: "Renew Santa Clara business tax certificate",
    id: "santaclara.business-tax-certificate",
    addition:
      "A new owner normally files a new Business License Application. Santa Clara Finance identifies a possible exception for a corporation whose tax ID is unchanged; verify that exception with the city rather than assuming the certificate transfers.",
    spanish:
      "Renueve el impuesto de licencia comercial de Santa Clara al vencer el certificado. La ciudad permite 30 días después del vencimiento para pagar sin multa; ese período no cambia el vencimiento legal. Confirme la fecha de su cuenta y las reglas para negocios nuevos o morosos. Normalmente, el nuevo titular presenta una solicitud nueva. Finanzas identifica una posible excepción para una sociedad anónima con la misma identificación fiscal; verifíquela con la ciudad.",
    url: "https://www.santaclaraca.gov/our-city/departments-a-f/finance/finance-faq",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "assigned",
      text: "At certificate expiration; 30-day penalty-free grace period",
    },
  },
  {
    city: "Santee",
    county: "San Diego",
    title: "Renew a Santee business license by its listed expiration",
    id: "local-licenses-renewal",
    addition:
      "Santee business licenses are not transferable. For a change in ownership, file a new business license application so the old account can be closed instead of renewed for the buyer.",
    spanish:
      "Santee suele emitir la licencia por un año si el certificado no señala otra fecha. Renueve a más tardar en la fecha de vencimiento mediante el portal municipal. Revise por separado cualquier permiso regulatorio. Las licencias no son transferibles: ante un cambio de titular, presente una solicitud nueva para que se cierre la cuenta anterior en lugar de renovarla para el comprador.",
    url: "https://www.cityofsanteeca.gov/business/business-licenses/business-license-faqs",
    schedule: {
      frequency: "ongoing",
    },
  },
  {
    city: "Sunnyvale",
    county: "Santa Clara",
    title: "Renew Sunnyvale business license tax",
    id: "business-license",
    addition:
      "If you stop doing business in Sunnyvale or need to update the existing account, use the city’s Business Status Change form rather than the regular renewal process.",
    spanish:
      "Las licencias se renuevan cada dos años y el impuesto de ambos años se paga en conjunto para recibir el certificado. Si deja de operar en Sunnyvale o necesita actualizar la cuenta existente, use el formulario municipal de cambio de estado del negocio en lugar del trámite normal de renovación.",
    url: "https://www.sunnyvale.ca.gov/business-and-development/your-business-center/business-licenses",
    schedule: {
      rrule: "FREQ=YEARLY;INTERVAL=2",
      anchor: "license_issued",
      text: "Every two years",
    },
  },
  {
    city: "Carlsbad",
    county: "San Diego",
    title: "Renew Carlsbad business license",
    id: "business-license",
    addition:
      "A city license does not transfer to another owner. When the same licensee moves the business, ask the city about amending the license for the new location and verify zoning separately.",
    spanish:
      "El código municipal exige pagar el impuesto anual por adelantado el primer día del mes en que se estableció el negocio. La multa es del 25 % después de 60 días y del 50 % después de 90 días. La licencia municipal no se transfiere a otro titular. Si el mismo titular traslada el negocio, consulte cómo modificar la licencia y verifique la zonificación por separado.",
    url: "https://ecode360.com/44003363",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
      text: "First day of the anniversary month",
    },
  },
  {
    city: "San Diego",
    county: "San Diego",
    title: "Obtain and renew San Diego Business Tax Certificate",
    id: "sandiego.business-tax-certificate",
    addition:
      "If ownership changes, the new owner must obtain a new certificate. For a corporate or LLC name amendment without a change in ownership, the city instead requests the amended formation documents and proof of the federal employer identification number.",
    spanish:
      "Obtenga un certificado de impuesto comercial de San Diego por cada ubicación. El impuesto inicial vence al comenzar; solicite y pague pronto para evitar el umbral de mora de 15 días. La renovación suele vencer el primer día del mes posterior al vencimiento del certificado. Confirme la fecha y el plazo; no recibir aviso no los extiende. Si cambia el titular, el nuevo propietario debe obtener otro certificado. Si solo cambia el nombre de la sociedad o LLC sin cambio de titular, presente los documentos constitutivos modificados y el comprobante de la identificación patronal federal.",
    url: "https://www.sandiego.gov/treasurer/taxesfees/btax/btaxfaq",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "assigned",
      text: "Generally the first day of the month after certificate expiration",
    },
  },
  {
    city: "Concord",
    county: "Contra Costa",
    title: "Renew a Concord business license",
    id: "business-license",
    addition:
      "If you stop operating in Concord, use the city’s dedicated Close a business license link. Closing the license is separate from the annual renewal and from ending a state entity registration.",
    spanish:
      "Concord exige licencia comercial para actividades en la ciudad, incluidos negocios en casa, contratistas, arrendadores, fabricantes, minoristas y profesionales. La ciudad ofrece solicitud y renovación. Si deja de operar en Concord, use el enlace municipal de cierre de licencia. Cerrar la licencia es distinto de la renovación anual y de cancelar el registro estatal de la entidad.",
    url: "https://cityofconcord.org/378/Business-Licenses",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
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
