/**
 * Écran « Communiquer » : visuel prêt à publier (carré ou story) et légende, générés par l'API
 * (POST /api/fairs/:key/visuals). En corse, rien ne sort (téléchargement, copie, partage)
 * tant que l'organisateur n'a pas coché « J'ai relu ».
 */
import { LANGS, sortProgram, type Lang, type ProgramItem } from "@fierelink/shared";
import { useEffect, useMemo, useState } from "react";
import { api, ApiError, type VisualRequest, type VisualResult } from "../api";
import { copyText } from "../share";
import { COMM } from "./communicateI18n";
import { NEW_FAIR } from "./newFairI18n";
import { Choice } from "./parts";

interface Props {
  fairKey: string;
  fairName: string;
  program: ProgramItem[];
  lang: Lang;
  toast: (message: string) => void;
  /** État vide (pas de programme) : mène à l'ajout du premier rendez-vous. */
  onAddEvent?: () => void;
}

const LANG_NAMES: Record<Lang, string> = { fr: "Français", co: "Corsu", en: "English", it: "Italiano" };
const fileName = (fairName: string, format: string, lang: Lang) =>
  `${fairName.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${format}-${lang}.png`;

/** PNG en data URI → fichier (décodage local : la CSP interdit fetch() sur une URL data:). */
function dataUriToFile(uri: string, name: string): File {
  const bin = atob(uri.slice(uri.indexOf(",") + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], name, { type: "image/png" });
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Communicate({ fairKey, fairName, program, lang, toast, onAddEvent }: Props) {
  const t = COMM[lang];
  const events = useMemo(() => sortProgram(program), [program]);
  const [format, setFormat] = useState<VisualRequest["format"]>("carre");
  const [visualLang, setVisualLang] = useState<Lang>(lang);
  const [target, setTarget] = useState<VisualRequest["target"]>("benevole");
  const [picked, setPicked] = useState<string[]>(() => events.slice(0, 3).map((e) => e.id));
  const [result, setResult] = useState<VisualResult | null>(null);
  const [caption, setCaption] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Programme modifié ailleurs : on retire les temps forts qui n'existent plus.
  useEffect(() => setPicked((p) => p.filter((id) => events.some((e) => e.id === id))), [events]);

  const locked = Boolean(result?.relecture_humaine_requise) && !reviewed;
  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]));

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const r = await api.visual(fairKey, { format, lang: visualLang, target, ...(picked.length ? { highlights: picked } : {}) });
      setResult(r);
      setCaption(r.caption);
      setReviewed(false);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 401 ? t.errors.login : e instanceof ApiError && e.status === 429 ? t.errors.rate : t.errors.offline);
    } finally {
      setBusy(false);
    }
  }

  const file = () => dataUriToFile(result!.image, fileName(fairName, result!.format, result!.lang));

  function onDownload() {
    download(file());
    toast(t.downloaded);
  }

  async function onCopy() {
    toast((await copyText(caption)) === "copied" ? t.copied : t.copyFailed);
  }

  /** Feuille de partage du téléphone avec l'image et la légende ; sinon, téléchargement de l'image. */
  async function onShare() {
    const f = file();
    if (navigator.canShare?.({ files: [f] })) {
      try {
        await navigator.share({ files: [f], text: caption, title: fairName });
        toast(t.shared);
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    download(f);
    toast(t.downloaded);
  }

  return (
    <main className="section-scroll communicate">
      <p className="muted">{t.intro}</p>
      <div className="communicate-grid">
        <section className="panel-card" aria-labelledby="visual-settings">
          <header className="panel-head"><h2 id="visual-settings">{t.settings}</h2></header>
          <Choice label={t.format} value={format}
            options={[{ value: "carre", text: t.square }, { value: "story", text: t.story }]}
            onChange={(v) => setFormat(v)} />
          <Choice label={t.lang} value={visualLang}
            options={LANGS.map((l) => ({ value: l, text: LANG_NAMES[l] }))}
            onChange={(v) => setVisualLang(v)} />
          <Choice label={t.target} value={target}
            options={[{ value: "benevole", text: t.targetVolunteer }, { value: "public", text: t.targetPublic }]}
            onChange={(v) => setTarget(v)} />
          <fieldset className="choice highlights-picker">
            <legend>{t.highlights}</legend>
            <p className="muted small">{t.highlightsHint}</p>
            {events.length === 0 && (
              <div className="empty-state" role="status">
                <p>{NEW_FAIR[lang].noHighlights}</p>
                {onAddEvent && <button type="button" className="text-link" onClick={onAddEvent}>{NEW_FAIR[lang].addFirstEvent}</button>}
              </div>
            )}
            {events.map((e) => (
              <label key={e.id} className="check-input">
                <input type="checkbox" checked={picked.includes(e.id)} disabled={!picked.includes(e.id) && picked.length >= 3}
                  onChange={() => toggle(e.id)} />
                <span className="highlight-time">{e.start.slice(11, 16)}</span>
                <span>{e.title}</span>
              </label>
            ))}
          </fieldset>
          {events.length > 0 && (
            <button type="button" className="big-btn" onClick={generate} disabled={busy}>
              {busy ? t.generating : result ? t.regenerate : t.generate}
            </button>
          )}
          {error && <p className="error" role="alert">{error}</p>}
        </section>

        {result && (
          <section className="panel-card visual-result" aria-labelledby="visual-preview">
            <header className="panel-head">
              <h2 id="visual-preview">{t.preview}</h2>
              <span className="muted small">{t.measured(result.timings.imageMs)}</span>
            </header>
            <img className={`visual-preview ${result.format}`} src={result.image} width={result.width} height={result.height}
              alt={t.previewAlt(result.format === "carre" ? t.square : t.story)} />

            {result.relecture_humaine_requise && (
              <div className="review-box" role="note">
                <p className="review-title">{t.review}</p>
                <p className="small">{t.reviewHint}</p>
                <label className="check-input">
                  <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
                  {t.reviewed}
                </label>
              </div>
            )}

            <label className="field">
              <span>{t.caption}</span>
              <span className="muted small">{t.captionHint}</span>
              <textarea className="message" rows={7} value={caption} onChange={(e) => setCaption(e.target.value)} />
            </label>
            {result.captionSource === "repli" && <p className="muted small caption-fallback" role="status">{t.fallback}</p>}

            <div className="visual-actions">
              <button type="button" className="big-btn download-btn" onClick={onDownload} disabled={locked}>{t.download}</button>
              <button type="button" className="link" onClick={onCopy} disabled={locked}>{t.copy}</button>
              <button type="button" className="link" onClick={onShare} disabled={locked}>{t.share}</button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
