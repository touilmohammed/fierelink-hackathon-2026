/**
 * Parcours d'inscription bénévole (M2) :
 * 1. Formulaire d'inscription (nom, prénom, âge >= 18, téléphone, disponibilités)
 * 2. Confirmation enregistrée localement + espace organisateur pour contacter/ajouter sur WhatsApp.
 */
import {
  VOLUNTEER_TIME_SLOT_LABELS,
  type VolunteerRegistration,
  type VolunteerRegistrationInput,
} from "@fierelink/shared";
import { useState } from "react";
import { api } from "../../api";
import { useOnline } from "../../hooks";
import { Step1ProfileForm } from "./Step1ProfileForm";

export const VOLUNTEER_REGISTRATION_STORAGE_KEY = "fierelink_volunteer_registration";

interface Props {
  fairId: string;
  onBackToFair: () => void;
}

function loadSavedRegistration(): VolunteerRegistration | null {
  try {
    const raw = localStorage.getItem(VOLUNTEER_REGISTRATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VolunteerRegistration;
    if (!parsed?.firstName || !parsed?.lastName || !parsed?.phone) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveRegistration(reg: VolunteerRegistration): void {
  try {
    localStorage.setItem(VOLUNTEER_REGISTRATION_STORAGE_KEY, JSON.stringify(reg));
  } catch {
    // Stockage plein ou bloqué
  }
}

function whatsappLink(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  const normalized = digits.startsWith("0") ? `33${digits.slice(1)}` : digits.replace(/^\+/, "");
  return `https://wa.me/${normalized}`;
}

export function VolunteerJoinFlow({ fairId, onBackToFair }: Props) {
  const online = useOnline();
  const [saved, setSaved] = useState<VolunteerRegistration | null>(() => loadSavedRegistration());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminList, setAdminList] = useState<VolunteerRegistration[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);

  const handleSubmit = async (input: VolunteerRegistrationInput) => {
    setError(null);
    setLoading(true);
    try {
      const { volunteer } = await api.registerVolunteer(input);
      saveRegistration(volunteer);
      setSaved(volunteer);
    } catch (err) {
      setError((err as Error).message || "Impossible d'enregistrer ton inscription.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    try {
      localStorage.removeItem(VOLUNTEER_REGISTRATION_STORAGE_KEY);
    } catch {
      // Ignorer
    }
    setSaved(null);
    setError(null);
  };

  const toggleAdmin = async () => {
    const next = !showAdmin;
    setShowAdmin(next);
    if (next) {
      setAdminLoading(true);
      try {
        const res = await api.listVolunteers(fairId);
        setAdminList(res.volunteers);
      } catch {
        setAdminList([]);
      } finally {
        setAdminLoading(false);
      }
    }
  };

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>FiereLink · Bénévoles</h1>
          <p className="muted small">Festa di u Legnu · Vezzani & Padula</p>
        </div>
        <button type="button" className="back-btn" onClick={onBackToFair}>
          ← Foire
        </button>
      </header>

      {!online && (
        <div className="offline" role="status">
          📴 Hors ligne : connexion requise pour envoyer une nouvelle inscription.
        </div>
      )}

      <main className="volunteer-scroll">
        {showAdmin ? (
          <div className="volunteer-form">
            <div className="match-head">
              <h2 style={{ margin: 0 }}>Bénévoles inscrits ({adminList.length})</h2>
              <button type="button" className="btn-ghost" style={{ width: "auto" }} onClick={() => setShowAdmin(false)}>
                Fermer
              </button>
            </div>
            <p className="muted small">
              Contacte les bénévoles par téléphone ou ajoute-les au groupe WhatsApp de dispatch.
            </p>

            {adminLoading && <p className="muted">Chargement…</p>}
            {!adminLoading && adminList.length === 0 && (
              <div className="card" style={{ margin: 0 }}>
                <p className="muted" style={{ margin: 0 }}>Aucun bénévole inscrit pour le moment.</p>
              </div>
            )}

            {adminList.map((v) => (
              <article key={v.id} className="card" style={{ margin: 0 }}>
                <div className="match-head">
                  <strong>{v.firstName} {v.lastName}</strong>
                  <span className="muted small">{v.age} ans</span>
                </div>
                <div className="small">📱 {v.phone}</div>
                <div className="chips chips-grid">
                  {v.availabilities.map((slot) => (
                    <span key={slot} className="slot-badge">{VOLUNTEER_TIME_SLOT_LABELS[slot]}</span>
                  ))}
                </div>
                <div className="actions">
                  <a className="btn" href={`tel:${v.phone.replace(/\s+/g, "")}`}>📞 Appeler</a>
                  <a className="btn" style={{ background: "var(--green)" }} href={whatsappLink(v.phone)} target="_blank" rel="noreferrer">
                    💬 WhatsApp
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : saved ? (
          <div className="volunteer-form">
            <article className="card pass-card" style={{ margin: 0 }}>
              <div className="pass-banner">
                <div>
                  <div className="muted small">Inscription enregistrée</div>
                  <h2 style={{ margin: "0.15rem 0 0" }}>{saved.firstName} {saved.lastName}</h2>
                </div>
                <span className="score-badge">✅ Confirmé</span>
              </div>

              <div className="pass-meta">
                <div>🎂 <strong>{saved.age} ans</strong></div>
                <div>📱 <strong>{saved.phone}</strong></div>
              </div>

              <div className="field">
                <span className="field-label">Tes disponibilités</span>
                <div className="chips chips-grid">
                  {saved.availabilities.map((slot) => (
                    <span key={slot} className="slot-badge">{VOLUNTEER_TIME_SLOT_LABELS[slot]}</span>
                  ))}
                </div>
              </div>

              <div className="demo">
                <strong>📲 Et ensuite ?</strong> Les organisateurs ont bien reçu ton numéro et tes horaires. Ils te contacteront et t'ajouteront au groupe WhatsApp de l'équipe pour le dispatch.
              </div>

              <button type="button" className="btn-primary" onClick={onBackToFair}>
                🗺️ Retour au plan de la foire
              </button>
            </article>

            <button type="button" className="btn-ghost" onClick={handleReset}>
              Modifier / nouvelle inscription
            </button>
          </div>
        ) : (
          <Step1ProfileForm
            fairId={fairId}
            submitting={loading}
            serverError={error}
            onSubmit={handleSubmit}
          />
        )}

        {!showAdmin && (
          <div style={{ padding: "1.2rem 1rem 0", textAlign: "center" }}>
            <button type="button" className="btn-ghost" onClick={toggleAdmin}>
              📋 Espace organisateur : voir les inscrits
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
