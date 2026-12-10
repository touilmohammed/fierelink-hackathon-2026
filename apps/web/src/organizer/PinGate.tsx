/**
 * Accès au mode organisateur par code PIN (prototype, en attendant de vrais comptes).
 * Pavé numérique à gros boutons : pas de clavier à faire apparaître, utilisable avec des gants.
 * Hors ligne, on laisse entrer (le plan est local) en prévenant que le planning ne suivra pas.
 */
import type { Lang } from "@fierelink/shared";
import { useState } from "react";
import { api, organizerPin } from "../api";
import { ORG } from "../i18n";

const LENGTH = 4;

export function PinGate({ lang, onUnlock }: { lang: Lang; onUnlock: (offline: boolean) => void }) {
  const t = ORG[lang];
  const [pin, setPin] = useState("");
  const [status, setStatus] = useState<"idle" | "checking" | "wrong" | "limited">("idle");

  async function submit(code: string) {
    setStatus("checking");
    const r = await api.checkOrganizerPin(code);
    if (r === "ok" || r === "offline") { organizerPin.set(code); onUnlock(r === "offline"); return; }
    setPin("");
    setStatus(r);
  }
  const press = (d: string) => {
    if (status === "checking" || pin.length >= LENGTH) return;
    const next = pin + d;
    setPin(next);
    setStatus("idle");
    if (next.length === LENGTH) void submit(next);
  };

  return (
    <div className="pin-gate topo">
      <img className="pin-logo" src="/logo-full.png" alt="FiereLink" width={260} height={201} />
      <h2>🔒 {t.pinTitle}</h2>
      <p>{t.pinIntro}</p>
      <div className="pin-dots" aria-label={`${pin.length}/${LENGTH}`}>
        {Array.from({ length: LENGTH }, (_, i) => <span key={i} className={i < pin.length ? "on" : ""} />)}
      </div>
      {status === "wrong" && <p className="error" role="alert">{t.pinWrong}</p>}
      {status === "limited" && <p className="error" role="alert">{t.pinLimited}</p>}
      <div className="pin-pad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" onClick={() => press(d)}>{d}</button>)}
        <button type="button" className="pin-erase" aria-label={t.pinErase} onClick={() => setPin((p) => p.slice(0, -1))}>⌫</button>
        <button type="button" onClick={() => press("0")}>0</button>
        <span />
      </div>
    </div>
  );
}
