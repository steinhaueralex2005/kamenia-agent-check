// Agent-Readiness-Check (KAMENIA, eigener Code, 07.12.2026).
// Prüft, ob eine Firmenwebsite für KI-Agenten gut lesbar ist. Reine Funktionen ohne DOM,
// damit sie im Browser und unter Node (Tests) gleich laufen.

/** Ergebnisstufen. */
export const STUFE = { GUT: "gut", TEILWEISE: "teilweise", FEHLT: "fehlt", UNBEKANNT: "unbekannt" };

/**
 * Liest alle JSON-LD-Blöcke und gibt die gefundenen @type-Werte zurück.
 *
 * :param html: Quelltext der Seite.
 * :return: {typen: string[], fehlerhaft: number}
 */
export function jsonLdTypen(html) {
  const typen = new Set();
  let fehlerhaft = 0;
  const bloecke = html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi);
  for (const block of bloecke) {
    try {
      sammleTypen(JSON.parse(block[1]), typen);
    } catch {
      fehlerhaft += 1;
    }
  }
  return { typen: [...typen], fehlerhaft };
}

function sammleTypen(knoten, typen) {
  if (Array.isArray(knoten)) {
    knoten.forEach((k) => sammleTypen(k, typen));
  } else if (knoten && typeof knoten === "object") {
    const typ = knoten["@type"];
    (Array.isArray(typ) ? typ : typ ? [typ] : []).forEach((t) => typen.add(String(t).replace(/^https?:\/\/schema\.org\//i, "")));
    Object.values(knoten).forEach((wert) => sammleTypen(wert, typen));
  }
}

function sichtbarerText(html) {
  return html
    .replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&euro;|&#8364;|&#x20ac;/gi, "€")
    .replace(/\s+/g, " ")
    .trim();
}

// Firma: Organization, LocalBusiness und ihre häufigen schema.org-Unterklassen (Handwerk, Praxis, Handel, Gastronomie).
const UNTERNEHMEN = ["Organization", "LocalBusiness", "ProfessionalService", "Corporation", "Store", "Restaurant",
  "HomeAndConstructionBusiness", "Electrician", "Plumber", "HousePainter", "RoofingContractor", "GeneralContractor",
  "HVACBusiness", "Locksmith", "MovingCompany", "AutoRepair", "AutomotiveBusiness", "Dentist", "MedicalBusiness",
  "Physician", "HealthAndBeautyBusiness", "BeautySalon", "HairSalon", "LegalService", "Attorney", "AccountingService",
  "FinancialService", "FoodEstablishment", "Bakery", "CafeOrCoffeeShop", "LodgingBusiness", "Hotel", "SportsActivityLocation",
  "EducationalOrganization", "OnlineBusiness", "OnlineStore"];
const ANGEBOT = ["Service", "Offer", "Product", "OfferCatalog", "AggregateOffer"];

/**
 * Prüft den Quelltext einer Seite. Jede Prüfung hat Titel, Stufe, Befund und Tipp.
 *
 * :param html: Quelltext der Startseite.
 * :return: Liste der Prüfungen.
 */
export function pruefeHtml(html) {
  const text = sichtbarerText(html);
  const { typen, fehlerhaft } = jsonLdTypen(html);
  const hat = (liste) => typen.some((t) => liste.includes(t));
  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  const ohneSvg = html.replace(/<svg[\s\S]*?<\/svg>/gi, "");
  const titel = /<title[^>]*>\s*[^<\s][^<]*<\/title>/i.test(ohneSvg);
  const beschreibung = metaBeschreibung(html).length >= 30;
  const preise = (text.match(/\d[\d.,]*\s?(€|EUR)|(€|EUR)\s?\d/g) || []).length;
  const kontakt = /href=["']?(tel:|mailto:)/i.test(html) || /<form[^>]*(kontakt|contact|anfrage|inquiry)/i.test(html)
    || /<textarea[\s>]/i.test(html);
  const sprache = /<html[^>]+lang=["'][a-z]{2}/i.test(html);
  const agentenHinweis = /agent-manifest\.json|llms\.txt/i.test(html);

  return [
    {
      id: "jsonld",
      titel: "Strukturierte Daten (JSON-LD)",
      stufe: typen.length === 0 ? STUFE.FEHLT : hat(UNTERNEHMEN) && hat(ANGEBOT) ? STUFE.GUT : STUFE.TEILWEISE,
      befund: typen.length ? `Gefunden: ${typen.slice(0, 8).join(", ")}${fehlerhaft ? ` · ${fehlerhaft} Block fehlerhaft` : ""}` : `Keine strukturierten Daten gefunden${fehlerhaft ? ` (${fehlerhaft} fehlerhafter Block)` : ""}.`,
      tipp: "Firma (Organization/LocalBusiness) und Leistungen mit Preisen (Service/Offer) als JSON-LD beschreiben. Das hilft Agenten, Firma und Angebot sicher einzuordnen.",
    },
    {
      id: "faq",
      titel: "Häufige Fragen maschinenlesbar",
      stufe: typen.includes("FAQPage") ? STUFE.GUT : STUFE.FEHLT,
      befund: typen.includes("FAQPage") ? "FAQPage vorhanden." : "Keine FAQPage gefunden.",
      tipp: "Die 5 häufigsten Kundenfragen mit Antwort als FAQPage auszeichnen.",
    },
    {
      id: "titel",
      titel: "Titel und Beschreibung",
      stufe: titel && beschreibung ? STUFE.GUT : titel || beschreibung ? STUFE.TEILWEISE : STUFE.FEHLT,
      befund: `Titel ${titel ? "vorhanden" : "fehlt"}, Beschreibung ${beschreibung ? "vorhanden" : "fehlt oder zu kurz"}.`,
      tipp: "Ein klarer Titel und eine Beschreibung mit Leistung und Zielgruppe in einem Satz.",
    },
    {
      id: "h1",
      titel: "Eine klare Hauptüberschrift",
      stufe: h1 === 1 ? STUFE.GUT : h1 === 0 ? STUFE.FEHLT : STUFE.TEILWEISE,
      befund: `${h1} Hauptüberschrift(en) (h1).`,
      tipp: "Genau eine h1, die sagt, was die Firma anbietet.",
    },
    {
      id: "preise",
      titel: "Preise als Text",
      stufe: preise >= 3 ? STUFE.GUT : preise > 0 ? STUFE.TEILWEISE : STUFE.FEHLT,
      befund: preise ? `${preise} Preisangabe(n) im Text gefunden.` : "Keine Preise im Text gefunden.",
      tipp: "Agenten vergleichen Preise. Mindestens „ab“-Preise als Text, nicht nur im Bild oder PDF.",
    },
    {
      id: "kontakt",
      titel: "Kontaktweg",
      stufe: kontakt ? STUFE.GUT : STUFE.FEHLT,
      befund: kontakt ? "Formular, Telefon- oder Mail-Link vorhanden." : "Kein Formular und kein tel:/mailto:-Link gefunden.",
      tipp: "Ein klickbarer Kontaktweg, damit ein Agent den nächsten Schritt nennen kann.",
    },
    {
      id: "sprache",
      titel: "Sprache angegeben",
      stufe: sprache ? STUFE.GUT : STUFE.FEHLT,
      befund: sprache ? "lang-Attribut gesetzt." : "Kein lang-Attribut am html-Element.",
      tipp: "<html lang=\"de\"> setzen.",
    },
    {
      id: "agenten",
      titel: "Verweis auf Agenten-Dateien im Quelltext",
      stufe: agentenHinweis ? STUFE.GUT : STUFE.FEHLT,
      befund: agentenHinweis ? "Die Seite verweist auf eine Agenten-Datei." : "Im Quelltext kein Verweis auf llms.txt oder agent-manifest.json. Ob die Dateien unter Ihrer Adresse liegen, prüft dieser Check nicht.",
      tipp: "Falls vorhanden: llms.txt im Quelltext verlinken. Falls nicht: eine llms.txt mit Leistungen und Preisen anlegen, oder eine Agenten-Website nach dem offenen Agentic-Web-Standard bauen.",
    },
  ];
}

/**
 * Wertet robots.txt aus: Werden bekannte KI-Crawler komplett ausgesperrt?
 *
 * :param robots: Inhalt der robots.txt.
 * :return: Eine Prüfung.
 */
export function pruefeRobots(robots) {
  const bots = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "OAI-SearchBot", "Claude-SearchBot"];
  const gesperrt = [];
  for (const gruppe of robotsGruppen(robots)) {
    const agenten = gruppe.agenten;
    const alles = gruppe.regeln.some((r) => /^disallow:\s*\/$/i.test(r));
    if (!alles) continue;
    for (const a of agenten) {
      if (a === "*") gesperrt.push("alle (*)");
      else if (bots.some((b) => b.toLowerCase() === a.toLowerCase())) gesperrt.push(a);
    }
  }
  return {
    id: "robots",
    titel: "KI-Crawler zugelassen (robots.txt)",
    stufe: gesperrt.length ? STUFE.FEHLT : STUFE.GUT,
    befund: gesperrt.length ? `Ausgesperrt: ${gesperrt.join(", ")}.` : "Keine bekannten KI-Crawler komplett ausgesperrt.",
    tipp: "Wer von KI-Assistenten empfohlen werden will, sollte deren Such-Crawler nicht aussperren. Das ist eine bewusste Entscheidung.",
  };
}

/**
 * Zerlegt robots.txt in Gruppen. Eine Gruppe beginnt mit einer oder mehreren
 * User-agent-Zeilen; eine neue Gruppe startet erst, wenn nach Regelzeilen wieder
 * eine User-agent-Zeile kommt. Kommentare (#) werden entfernt.
 *
 * :param robots: Inhalt der robots.txt.
 * :return: Liste von {agenten, regeln}.
 */
export function robotsGruppen(robots) {
  const gruppen = [];
  let aktuell = null;
  for (const roh of robots.split(/\r?\n/)) {
    const zeile = roh.replace(/#.*/, "").trim();
    if (!zeile) continue;
    const ua = zeile.match(/^user-agent:\s*(\S+)/i);
    if (ua) {
      if (!aktuell || aktuell.regeln.length) {
        aktuell = { agenten: [], regeln: [] };
        gruppen.push(aktuell);
      }
      aktuell.agenten.push(ua[1]);
    } else if (aktuell && /^(allow|disallow):/i.test(zeile)) {
      aktuell.regeln.push(zeile.replace(/\s+/g, " ").replace(/:\s*/, ": ").replace(/: $/, ":"));
    }
  }
  return gruppen;
}

/**
 * Liest den Inhalt der meta description, egal in welcher Reihenfolge und mit
 * welchen Anführungszeichen die Attribute stehen.
 *
 * :param html: Quelltext.
 * :return: Der Text der Beschreibung oder "".
 */
export function metaBeschreibung(html) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    if (!/\bname\s*=\s*["']?description["'\s/>]/i.test(tag)) continue;
    const inhalt = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (inhalt) return (inhalt[1] ?? inhalt[2] ?? inhalt[3] ?? "").trim();
  }
  return "";
}

/**
 * Fasst die Prüfungen zu einer Punktzahl 0–100 zusammen (unbekannt zählt nicht).
 *
 * :param pruefungen: Liste der Prüfungen.
 * :return: Punktzahl oder null, wenn nichts bewertbar war.
 */
export function punkte(pruefungen) {
  const wert = { gut: 1, teilweise: 0.5, fehlt: 0 };
  const bewertbar = pruefungen.filter((p) => p.stufe in wert);
  if (!bewertbar.length) return null;
  return Math.round((100 * bewertbar.reduce((s, p) => s + wert[p.stufe], 0)) / bewertbar.length);
}
