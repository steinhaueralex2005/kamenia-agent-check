// Was der Agent-Readiness-Check mit anderen Agenten-Seiten teilt, über seine Bridge.
// Nur die öffentlichen Prüfpunkte, darum darf jede Seite lesen. Nichts schreibt oder sendet.
import { CheckActions } from "../site-actions.js";

/**
 * Teilt die Prüfpunkte mit anderen Agenten-Seiten.
 */
class BridgeActions {
  /** Jede Herkunft: Die Daten sind öffentlich. */
  static EVERY_SITE = ["*"];

  /**
   * Registriert die geteilte Leseaktion.
   *
   * :param actions: Die Registry-Fassade der Runtime.
   */
  static async registerActions(actions) {
    actions.register({ ...CheckActions.criteriaAction(), availability: "bridge", callerOrigins: BridgeActions.EVERY_SITE });
  }
}

// Die Bridge ruft den Export registerActions auf.
export const registerActions = BridgeActions.registerActions;
