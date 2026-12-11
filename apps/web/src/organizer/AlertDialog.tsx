import { useEffect, useRef } from "react";
import type { Lang } from "@fierelink/shared";
import type { CheckItem } from "../logistics";
import { ORGANIZER_SECTIONS, type OrganizerSection } from "./navigation";
import { SHELL } from "./shellI18n";

interface Props {
  alerts: CheckItem[];
  siteName: string;
  lang: Lang;
  onClose: () => void;
  onOpenSection: (section: OrganizerSection) => void;
}

/** Section où traiter une alerte (aussi utilisée par le tableau de bord). */
export function alertSection(alert: CheckItem): OrganizerSection {
  if (alert.id === "volunteers") return "planning";
  if (alert.id === "events") return "program";
  return "map";
}

export function AlertDialog({ alerts, siteName, lang, onClose, onOpenSection }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const s = SHELL[lang];
  const activeAlerts = alerts.filter((alert) => alert.level !== "ok");

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Focus sur la boîte elle-même : « Fermer » ne s'allume pas d'office au toucher ; au clavier, Tab y mène avec l'anneau de focus.
    dialog?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className="alert-dialog" tabIndex={-1} aria-labelledby="alert-dialog-title" onCancel={(event) => {
      event.preventDefault();
      onClose();
    }}>
      <header className="alert-dialog-header">
        <div>
          <h2 id="alert-dialog-title">{s.alerts}</h2>
          <p className="muted small">{siteName}</p>
        </div>
        <button type="button" className="text-link no-arrow" onClick={onClose}>{s.closeAlerts}</button>
      </header>
      {activeAlerts.length === 0 ? <p className="alert-dialog-empty" role="status">{s.noActiveAlerts}</p> : (
        <ul className="alert-list">
          {activeAlerts.map((alert) => {
            const section = alertSection(alert);
            return (
              <li key={alert.id} className={`alert-entry ${alert.level}`}>
                <span className={`alert-level stamp ${alert.level === "warn" ? "is-action" : "is-info"} ${alert.level}`}>
                  {alert.level === "warn" ? s.severityWarning : s.severityInfo}
                </span>
                <p>{alert.text}</p>
                <button type="button" className="text-link alert-open" data-section={ORGANIZER_SECTIONS[section]}
                  onClick={() => onOpenSection(section)}>{s.openAlert}</button>
              </li>
            );
          })}
        </ul>
      )}
    </dialog>
  );
}
