import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import cityData from "../data/cities/CA.json";
const rows = [
  {
    city: "Los Angeles",
    county: "Los Angeles",
    title: "File the Los Angeles annual business tax renewal",
    id: "la.business-tax-registration",
    addition:
      "If you sell the business or stop operating in Los Angeles, use the Office of Finance’s Taxpayer Information Update form to cancel the city registration. Moving the office outside the city does not end local tax duties if covered business continues in Los Angeles.",
    spanish:
      "Presente la renovación anual del impuesto comercial de Los Angeles aunque no adeude impuesto. Vence el 1 de enero; confirme con Finanzas el último día para presentar sin multa, normalmente el último día de febrero. Un negocio registrado puede reunir los requisitos de exención si sus ingresos brutos mundiales del año anterior no superaron $100,000 y renovó a tiempo. Los arrendadores deben revisar los umbrales aparte. Si vende el negocio o deja de operar en la ciudad, cancele el registro con el formulario de actualización del contribuyente. Trasladar la oficina fuera de la ciudad no termina las obligaciones si continúa la actividad comercial cubierta en Los Angeles.",
    url: "https://finance.lacity.gov/tax-education/changing-or-closing-business/changing-or-closing-your-business",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=1",
      note: "confirm the current February filing cutoff",
    },
  },
  {
    city: "San Francisco",
    county: "San Francisco",
    title: "Renew San Francisco Business Registration Certificate",
    id: "business-registration",
    addition:
      "If a business or location closes, update the Treasurer’s account online and notify each relevant licensing agency separately. A final Annual Business Tax Return may also be required if the applicable thresholds were met.",
    spanish:
      "Renueve cada año mediante el formulario unificado de registro e impuesto comercial de San Francisco. El plazo ordinario es el último día de febrero; si cae en fin de semana o feriado legal, se admite el siguiente día hábil. Consulte el aviso del Tesorero para ese año. Si cierra el negocio o una sucursal, actualice la cuenta del Tesorero en línea y notifique por separado a cada agencia que emitió una licencia. Puede corresponder una declaración anual final si se alcanzaron los umbrales aplicables.",
    url: "https://sftreasurer.org/business/manage-your-business",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1;X-WEEKEND=NEXT-MONDAY",
      text: "Last day of February; next business day if applicable",
    },
  },
  {
    city: "Berkeley",
    county: "Alameda",
    title: "Renew Berkeley business license tax",
    id: "business-license-tax",
    addition:
      "If you close the business, submit a Closing Business Declaration within 90 days of closure. Use the applicable city form or the closing section of the renewal form, and report receipts from January 1 through the end of operations in that year as applicable.",
    spanish:
      "La renovación anual vence el 1 de enero después de que la licencia anterior expire el 31 de diciembre. Pague completamente antes del 1 de marzo para evitar multas e intereses. Si cierra el negocio, presente una declaración de cierre dentro de 90 días. Use el formulario municipal correspondiente o la sección de cierre de la renovación y, cuando corresponda, declare los ingresos del 1 de enero hasta el cese de operaciones de ese año.",
    url: "https://berkeleyca.gov/doing-business/operating-berkeley/business-tax/business-tax-certificate-renewals-changes-and-closures",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=1",
      note: "pay before March 1 to avoid penalties and interest",
    },
  },
  {
    city: "Santa Rosa",
    county: "Sonoma",
    title: "Obtain and renew a Santa Rosa business tax certificate",
    id: "business-tax-certificate",
    addition:
      "If the business closes, use the city-linked portal’s Close a Business Tax Certificate option. The certificate does not close automatically; have the closure date, receipts through that date and any applicable new-owner information ready.",
    spanish:
      "Obtenga el certificado municipal de impuesto comercial. Los certificados anuales ordinarios expiran el 31 de diciembre. El código fija el vencimiento del impuesto el 1 de enero y el inicio de la mora después de febrero, salvo regla distinta. Si cierra el negocio, use la opción de cierre del certificado en el portal municipal. No se cierra automáticamente; reúna la fecha de cierre, los ingresos recibidos hasta ese día y, si corresponde, la información del nuevo titular.",
    url: "https://santarosa.hdlgov.com/Home/Index",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=1",
    },
  },
  {
    city: "San Jose",
    county: "Santa Clara",
    title: "Register for and renew San José Business Tax Certificate",
    id: "sanjose.business-tax-certificate",
    addition:
      "If the business ceases operating in San José or moves, use Finance’s Business Closure/Move form to report the change rather than leaving the business tax account unaddressed.",
    spanish:
      "Inscríbase para el certificado de impuesto comercial de San José dentro de los 90 días de iniciar. El primer impuesto vence legalmente al comenzar; el pago íntegro dentro de 90 días generalmente evita multa e intereses del primer pago. La mayoría de renovaciones vence el día 15 del mes de inicio, pero algunas cuentas tienen un calendario trimestral asignado. Confirme la fecha de su cuenta. Si deja de operar en San José o se muda, informe el cambio mediante el formulario de cierre o traslado de Finanzas.",
    url: "https://www.sanjoseca.gov/your-government/departments-offices/finance/business-tax-registration/business-tax-and-regulatory-permit-forms",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "assigned",
      text: "Generally the 15th of the original business-start month; some accounts have an assigned schedule",
    },
  },
  {
    city: "Oakland",
    county: "Alameda",
    title: "Renew Oakland Business Tax Certificate",
    id: "business-tax-certificate",
    addition:
      "If the business is discontinued or sold, use Oakland’s online Business Tax account closure process or provide written notice to close the account. Skipping a renewal does not notify the city of closure.",
    spanish:
      "Para un negocio o alquiler existente en Oakland, presente la renovación anual y pague el impuesto correspondiente a más tardar el 1 de marzo, aunque no reciba aviso. No es el trámite de inscripción inicial. Las tarifas varían según la clase y algunas exenciones exigen certificación al renovar. Si cesa o vende el negocio, use el cierre de cuenta de impuesto comercial en línea o avise por escrito. Omitir la renovación no notifica el cierre a la ciudad.",
    url: "https://www.oaklandca.gov/Business/Business-Taxes-Licenses-Permits",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=1",
      note: "certificate expires December 31",
    },
  },
  {
    city: "Chula Vista",
    county: "San Diego",
    title: "Renew Chula Vista business license",
    id: "chulavista.business-license",
    addition:
      "If you stop conducting business in Chula Vista, use the city’s Close business license option instead of renewing the account.",
    spanish:
      "Las licencias vencen el 31 de diciembre y el titular debe renovarlas; los avisos recientes señalan el 31 de enero como plazo de gracia sin multa. Si deja de operar en Chula Vista, use la opción municipal de cierre de licencia en vez de renovar la cuenta.",
    url: "https://cvapps.chulavistaca.gov/HDLBusinessLicenses/Home/Index",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=31",
    },
  },
  {
    city: "Long Beach",
    county: "Los Angeles",
    title: "Renew Long Beach business license",
    id: "longbeach.business-license",
    addition:
      "If you close the business or withdraw a pending license application, submit the Out of Business Notification Form. Check any balance first; closure does not erase taxes or fees owed. A change of ownership follows the city’s separate rules for that license type.",
    spanish:
      "Verifique si su actividad exige licencia comercial en Long Beach; los alquileres residenciales tienen reglas tributarias propias del inmueble. Para una licencia general vigente, la ciudad envía una factura anual. Pague antes de la fecha de mora de la factura para renovar sin otra solicitud. Si cierra el negocio o retira una solicitud pendiente, presente el aviso de cese de actividades. Revise el saldo: el cierre no elimina impuestos ni cargos. Un cambio de titular sigue reglas separadas según la licencia.",
    url: "https://www.longbeach.gov/finance/business-info/business-licenses/closing-a-business/",
    schedule: {
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
      text: "Delinquent date printed on the annual bill",
    },
  },
  {
    city: "Fresno",
    county: "Fresno",
    title: "Renew Fresno business tax certificate",
    id: "business-tax-certificate",
    addition:
      "If ownership changes, the Business Tax Certificate generally does not transfer to the buyer. The city directs the new owner to submit a new application and pay the processing fees rather than renewing under the seller’s certificate.",
    spanish:
      "La ciudad asigna el período de renovación. La mayoría de los certificados se renueva cada seis meses y algunos anualmente. Use la fecha del certificado o el calendario municipal. Por lo general, el pago vence dentro de 30 días del fin del período, con excepciones. Si cambia el titular, el certificado generalmente no se transfiere al comprador. La ciudad indica que el nuevo titular debe presentar una solicitud nueva y pagar los cargos de trámite en lugar de renovar el certificado del vendedor.",
    url: "https://www.fresno.gov/finance/business-license-and-tax-certificate/frequently-asked-questions/",
    schedule: {
      frequency: "ongoing",
      text: "Usually within 30 days after the assigned renewal period ends",
    },
  },
  {
    city: "Santa Monica",
    county: "Los Angeles",
    title: "Review applicable local licenses and permits in Santa Monica",
    id: "local-licenses",
    addition:
      "If the business is sold, closes or moves out of Santa Monica, notify the Business License Office using its account closure process. Check for any remaining tax, fees or penalties based on the license expiration and the date city operations ended.",
    spanish:
      "Santa Monica exige la licencia y el impuesto municipal aplicables a negocios nuevos. La renovación anual vence el 1 de julio. El 31 de agosto es el último día para renovar antes de que empiece la mora el 1 de septiembre. Si vende, cierra o traslada el negocio fuera de Santa Monica, notifique a la oficina de licencias mediante el trámite de cierre. Revise si quedan impuestos, cargos o multas según el vencimiento y la fecha de cese de operaciones en la ciudad.",
    url: "https://businesslicense.smgov.net/PrimeWeb/Close/Close1",
    schedule: {
      rrule: "FREQ=YEARLY;BYMONTH=7;BYMONTHDAY=1",
      note: "renew by August 31 to avoid delinquency",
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
