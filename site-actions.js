// Lese-Aktion des Agent-Readiness-Checks: die Prüfpunkte mit Tipps.
// Sie kommen direkt aus pruefung.js, damit Agent und Seite dieselben Regeln nennen.
// Nichts wird gesendet, abgerufen oder gespeichert.
import { pruefeHtml, pruefeRobots } from "./pruefung.js";

/**
 * Liefert die Prüfpunkte des Checks als Daten für den Agenten.
 */
export class CheckActions {
  /** Öffentliche Adresse der Prüfseite, für den Link in Antworten. */
  static PAGE = "https://steinhaueralex2005.github.io/kamenia-agent-check/";

  /**
   * Die Prüfpunkte ohne Befund: Titel und Tipp, in der Reihenfolge der Seite.
   *
   * :return: Liste von {id, titel, tipp}.
   */
  static kriterien() {
    return [...pruefeHtml(""), pruefeRobots("")].map(({ id, titel, tipp }) => ({ id, titel, tipp }));
  }

  /**
   * Die Aktion get_check_criteria.
   *
   * :return: Die Aktionsdefinition für die Runtime.
   */
  static criteriaAction() {
    const ids = CheckActions.kriterien().map((k) => k.id);
    return {
      name: "get_check_criteria",
      description: "Read the checks of the free Agent Readiness Check: what an AI agent needs to read a small business website, with one tip per check. Optionally give one check id.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: {
            type: "string",
            enum: ids,
            description: "One check id. Leave out for all checks.",
          },
        },
      },
      execute: CheckActions.criteria,
    };
  }

  /**
   * Führt get_check_criteria aus.
   *
   * :param args: {id?}.
   * :return: Ergebnis mit Prüfpunkten, Seitenlink und Hinweis zur Bewertung.
   */
  static async criteria(args) {
    const alle = CheckActions.kriterien();
    const wahl = args && args.id ? alle.filter((k) => k.id === args.id) : alle;
    return {
      ok: true,
      checks: wahl,
      scoring: "Each check counts the same: good = 1, partial = 0.5, missing = 0. The score is the share of 100.",
      page: CheckActions.PAGE,
      note: "The check runs only in the visitor's browser on pasted page source. It reads nothing from other websites and guarantees no placement in AI answers.",
    };
  }

  /**
   * Registriert die Aktion für diese Seite.
   *
   * :param actions: Die Registry-Fassade der Runtime.
   */
  static async registerActions(actions) {
    actions.register(CheckActions.criteriaAction());
  }
}

// Die Runtime ruft den Export registerActions auf.
export const registerActions = CheckActions.registerActions;
