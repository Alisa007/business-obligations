import cityData from "../data/cities/CA.json";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

// california-business-account-changes-274.test.ts
{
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
}

// california-business-account-changes-275.test.ts
{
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
}

// california-business-account-changes-276.test.ts
{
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
}
