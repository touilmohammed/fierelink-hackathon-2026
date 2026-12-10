/**
 * Mode organisateur, pensé pour des personnes peu à l'aise avec le numérique (scénario A) :
 * une seule question par écran, gros boutons, toucher la carte plutôt que saisir des coordonnées,
 * possibilité de corriger à chaque étape, confirmation avant suppression.
 */
import {
  BARNUM, ELECTRICITY, LANGS, PROGRAM_KINDS, programDays, ProgramItemInputSchema, StandInputSchema, VOLUNTEER_TIME_SLOTS, ZONE_TYPES, label, planningTotals, sortProgram,
  type AccessPoint, type CategoryDef, type FairWeather, type PlanningRow, type ProgramItem, type LocalEvent, type TouristIndex, type FairSite, type LatLng, type Lang, type PlanOverlay, type Stand, type StandInput, type Zone, type ZoneType,
} from "@fierelink/shared";
import type L from "leaflet";
import { useCallback, useEffect, useState } from "react";
import { FairMapView } from "../components/FairMapView";
import { initialCorners, type Corners } from "../components/RotatedImage";
import { ORG, PROGRAM_KIND_LABELS, STRINGS, ZONE_LABELS } from "../i18n";
import { dayLabel, timeLabel } from "../components/ProgramView";
import { PROGRAM_DURATIONS, PROGRAM_HOURS, PROGRAM_MINUTES, draftFromItem, draftToInput, fairDays, placeAt, type ProgramDraft } from "./programDraft";
import { ZONE_COLORS, shortSlot, visitorUrl } from "../lib";
import { QrCode } from "../components/QrCode";
import { downloadText, exportFileName, standsCsv, compareSlots } from "../export";
import { accessChecklist, eventConflicts, type CheckItem } from "../logistics";
import { weatherAlerts } from "../weatherAlerts";
import { downscaleImage, type FairData, type useFairData } from "../store";
import { ApiError, api } from "../api";
import { useAsync } from "../hooks";
import { MESSAGE_KINDS, buildMessage, fairDates, type MessageKind } from "../communication";
import { icsFileName, programIcs } from "../ics";
import { copyText, shareOrCopy } from "../share";
import { SLOT_LABELS, joinUrl, planningCsv, siteRows, volunteerChecks } from "../planning";
import { VOLUNTEER_PASS_STORAGE_KEY } from "../features/volunteers/VolunteerJoinFlow";

type Store = ReturnType<typeof useFairData>;
type StandDraft = Partial<StandInput> & { id?: string };
interface PhotoDraft { url: string; corners: Corners; opacity: number; id?: string }

type Flow =
  | { kind: "idle" }
  | { kind: "stand"; step: "category" | "place" | "details"; draft: StandDraft; moveOnly?: boolean }
  | { kind: "zone"; step: "type" | "place" | "size"; draft: { type?: ZoneType; lat?: number; lng?: number; label?: string } }
  | { kind: "photo"; step: "pick" | "adjust"; draft?: PhotoDraft }
  | { kind: "standMenu"; stand: Stand; confirmDelete?: boolean }
  | { kind: "zoneMenu"; zone: Zone; confirmDelete?: boolean }
  | { kind: "volunteers" }
  | { kind: "communicate"; msg: MessageKind; msgLang: Lang; text: string }
  | { kind: "program"; step: "list" | "kind" | "place" | "details" | "item"; draft: ProgramDraft; moveOnly?: boolean; confirmDelete?: boolean };

const LEVEL_ORDER: Record<CheckItem["level"], number> = { warn: 0, info: 1, ok: 2 };
const ZONE_SIZES = [{ key: "small", radiusM: 6 }, { key: "medium", radiusM: 12 }, { key: "large", radiusM: 25 }] as const;
const METERS = [3, 6, 9, 12];

interface Props {
  site: FairSite;
  categories: CategoryDef[];
  zoneTypes?: readonly ZoneType[];
  data: FairData;
  store: Store;
  /** Points d'accès et de sécurité recensés autour du site (OSM). */
  /** null tant que la recherche n'a pas abouti. */
  access: AccessPoint[] | null;
  accessFailed?: boolean;
  /** Météo des dates de la foire (prévision ou repère de l'an dernier). */
  weather?: FairWeather | null;
  fairStart: string;
  fairEnd: string;
  /** Agenda autour du site (null : indisponible ou hors Corse). */
  events?: LocalEvent[] | null;
  /** Public potentiel : touristes hébergés autour du site ce mois-là (null : indisponible ou hors Corse). */
  tourist?: TouristIndex | null;
  /** Foire côté API bénévoles (planning, lien d'inscription). */
  volunteerFairId: string;
  fairName: string;
  sites: FairSite[];
  lang: Lang;
}

export function Organizer({ site, categories, zoneTypes = ZONE_TYPES, data, store, access, accessFailed = false, weather, fairStart, fairEnd, events = null, tourist = null, volunteerFairId, fairName, sites, lang }: Props) {
  const t = ORG[lang];
  const [flow, setFlow] = useState<Flow>({ kind: "idle" });
  const [toast, setToast] = useState<string | null>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showChecks, setShowChecks] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  // Planning des bénévoles : tenu par l'API (inscriptions depuis les téléphones), rechargé à l'ouverture.
  const [planningKey, setPlanningKey] = useState(0);
  const planning = useAsync(() => api.volunteerPlanning(volunteerFairId), `planning:${volunteerFairId}:${planningKey}`);
  const refreshPlanning = () => setPlanningKey((k) => k + 1);

  /** Remet toute la démo dans son état de départ : plan, inscriptions bénévoles (API) et pass de cet appareil. */
  const resetDemo = () => {
    store.reset();
    localStorage.removeItem(VOLUNTEER_PASS_STORAGE_KEY);
    api.resetVolunteersDemo().then(refreshPlanning, () => { /* hors ligne : le plan est tout de même remis à zéro */ });
    setConfirmReset(false);
    setToast(t.demoReset);
  };
  /** Lien d'inscription : partage natif sur téléphone, sinon copie dans le presse-papiers. */
  async function shareJoinLink() {
    const url = joinUrl(window.location.href, volunteerFairId);
    report(await shareOrCopy({ title: t.shareJoinTitle, text: t.shareJoinText, url }), url);
  }
  function report(r: "shared" | "copied" | "cancelled" | "failed", fallback?: string) {
    if (r === "copied") setToast(t.linkCopied);
    else if (r === "failed") setToast(fallback ?? t.copyFailed);
  }

  /** Messages prêts à partager : programme, bénévoles, exposants (FR/CO/EN). */
  const messageText = (msg: MessageKind, msgLang: Lang) => buildMessage(msg, {
    fairName, startDate: fairStart, endDate: fairEnd, sites, program: data.program,
    appUrl: new URL(msg === "program" ? "/#programme" : "/", window.location.href).href,
    joinUrl: joinUrl(window.location.href, volunteerFairId),
    planning: planning.data?.rows ?? null,
  }, msgLang);
  const openCommunicate = (msg: MessageKind = "program", msgLang: Lang = lang) =>
    setFlow({ kind: "communicate", msg, msgLang, text: messageText(msg, msgLang) });
  const downloadIcs = () => {
    downloadText(programIcs(data.program, { fairName, sites, url: new URL("/#programme", window.location.href).href }), icsFileName(`programme ${fairName}`), "text/calendar;charset=utf-8");
    setToast(t.exported);
  };

  /** Impression du planning ou de l'affiche (la feuille du plan reste l'impression par défaut). */
  function printAs(mode: "printing-planning" | "printing-poster") {
    document.body.classList.add(mode);
    window.print();
  }
  useEffect(() => {
    const after = () => document.body.classList.remove("printing-planning", "printing-poster");
    window.addEventListener("afterprint", after);
    return () => window.removeEventListener("afterprint", after);
  }, []);

  const onMapReady = useCallback((m: L.Map) => setMap(m), []);

  const siteStands = data.stands.filter((s) => s.siteId === site.id);
  const siteZones = data.zones.filter((z) => z.siteId === site.id);
  const siteOverlay = data.overlays.find((o) => o.siteId === site.id) ?? null;
  const catOf = (key?: string) => categories.find((c) => c.key === key);
  const siteProgram = sortProgram(data.program.filter((p) => p.siteId === site.id));
  const zoneName = (z: Zone) => z.label ?? ZONE_LABELS[z.type][lang];
  const days = fairDays(fairStart, fairEnd);

  useEffect(() => { setFlow({ kind: "idle" }); }, [site.id]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(id);
  }, [toast]);

  const done = (msg = t.saved) => { setFlow({ kind: "idle" }); setToast(msg); setShowMore(false); setError(null); };

  // ---------- Enregistrements ----------

  function saveStand(draft: StandDraft) {
    const parsed = StandInputSchema.safeParse({ ...draft, siteId: site.id });
    if (!parsed.success) {
      setError(parsed.error.issues.some((i) => i.path[0] === "name") ? t.required : parsed.error.issues[0].message);
      return;
    }
    store.upsertStand({ ...parsed.data, id: draft.id ?? crypto.randomUUID(), fairId: "demo" });
    done();
  }

  function saveZone(radiusM: number) {
    if (flow.kind !== "zone" || !flow.draft.type || flow.draft.lat === undefined || flow.draft.lng === undefined) return;
    store.upsertZone({
      id: crypto.randomUUID(), fairId: "demo", siteId: site.id, type: flow.draft.type, label: flow.draft.label?.trim() || null,
      shape: { kind: "circle", lat: flow.draft.lat, lng: flow.draft.lng, radiusM },
    });
    done();
  }

  function savePhoto(d: PhotoDraft) {
    const overlay: PlanOverlay = {
      id: d.id ?? crypto.randomUUID(), fairId: "demo", siteId: site.id, imagePath: "local", imageUrl: d.url, opacity: d.opacity, ...d.corners,
    };
    store.setOverlay(site.id, overlay);
    done();
  }

  function saveProgram(draft: ProgramDraft) {
    const parsed = ProgramItemInputSchema.safeParse(draftToInput(draft, site.id));
    if (!parsed.success) {
      setError(parsed.error.issues.some((i) => i.path[0] === "title") ? t.progRequired : parsed.error.issues[0].message);
      return;
    }
    store.upsertProgram({ ...parsed.data, id: draft.id ?? crypto.randomUUID(), fairId: "demo" });
    done();
  }

  const timeRange = (d: ProgramDraft) => {
    const i = draftToInput(d, site.id);
    return i ? `${timeLabel(i.start, lang)} – ${timeLabel(i.end, lang)}` : "";
  };

  /** Après le placement : titre proposé (démonstration du stand, sinon le type), jour et heure par défaut. */
  function programDetails(draft: ProgramDraft): ProgramDraft {
    const stand = draft.standId ? siteStands.find((st) => st.id === draft.standId) : undefined;
    return {
      ...draft,
      title: draft.title || stand?.demonstration || (draft.kind ? PROGRAM_KIND_LABELS[draft.kind][lang] : ""),
      day: draft.day ?? days[0], hour: draft.hour ?? 10, minute: draft.minute ?? 0, duration: draft.duration ?? 60,
    };
  }

  async function onPickPhoto(file: File | undefined) {
    if (!file || !map) return;
    const img = await downscaleImage(file);
    setFlow({ kind: "photo", step: "adjust", draft: { url: img.dataUrl, corners: initialCorners(map, img.width, img.height), opacity: 0.6 } });
  }

  // ---------- Ce que la carte doit afficher selon l'étape ----------

  const placing = (flow.kind === "stand" || flow.kind === "zone" || flow.kind === "program") && flow.step === "place";
  const onMapClick = placing
    ? (p: LatLng) => setFlow((f) => {
      if (f.kind === "program") {
        const { standId, placeLabel } = placeAt(p, siteStands, siteZones, zoneName);
        return { ...f, draft: { ...f.draft, ...p, standId, placeLabel } };
      }
      return f.kind === "stand" || f.kind === "zone" ? ({ ...f, draft: { ...f.draft, ...p } } as Flow) : f;
    })
    : undefined;

  const ghost =
    flow.kind === "stand" && flow.draft.lat !== undefined && flow.draft.lng !== undefined
      ? { lat: flow.draft.lat, lng: flow.draft.lng, color: catOf(flow.draft.category)?.color ?? "#555", text: shortSlot(flow.draft.slot ?? null) }
      : flow.kind === "program" && flow.step === "place" && flow.draft.lat !== undefined && flow.draft.lng !== undefined
        ? { lat: flow.draft.lat, lng: flow.draft.lng, color: "#c0392b", text: flow.draft.kind ? PROGRAM_KIND_LABELS[flow.draft.kind].icon : "🗓️" }
        : null;
  // Rendez-vous ouvert (fiche ou formulaire) : on montre où il se tient.
  const programHighlight =
    flow.kind === "program" && (flow.step === "item" || flow.step === "details") && flow.draft.lat !== undefined && flow.draft.lng !== undefined
      ? { lat: flow.draft.lat, lng: flow.draft.lng, label: flow.draft.placeLabel ?? flow.draft.title ?? "" }
      : null;
  const ghostZone =
    flow.kind === "zone" && flow.draft.type && flow.draft.lat !== undefined && flow.draft.lng !== undefined
      ? { lat: flow.draft.lat, lng: flow.draft.lng, radiusM: 12, type: flow.draft.type }
      : null;

  const photoDraft = flow.kind === "photo" && flow.step === "adjust" ? flow.draft : undefined;
  const overlays: PlanOverlay[] = photoDraft
    ? [{ id: "draft", fairId: "demo", siteId: site.id, imagePath: "local", imageUrl: photoDraft.url, opacity: photoDraft.opacity, ...photoDraft.corners }]
    : siteOverlay ? [siteOverlay] : [];

  // Pendant un déplacement, on masque le stand à sa place d'origine (le fantôme le remplace).
  const editingId = flow.kind === "stand" ? flow.draft.id : undefined;
  const shownStands = editingId && placing ? siteStands.filter((s) => s.id !== editingId) : siteStands;

  // ---------- Résumé pour l'organisateur (ce qu'il suit aujourd'hui dans ses tableurs) ----------

  const elec = siteStands.filter((s) => s.electricity !== "none").length;
  const barnums = siteStands.filter((s) => s.barnum === "needed").length;
  const checks = [
    ...weatherAlerts(weather, site, fairStart, lang),
    ...accessChecklist(access, siteZones, lang, accessFailed ? "failed" : "loading"),
    ...eventConflicts(events, fairStart, fairEnd, lang),
    ...volunteerChecks(planning.data?.rows ?? null, site.id, lang),
  ]
    .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  const toCheck = checks.filter((c) => c.level === "warn").length;
  const meters = siteStands.reduce((sum, s) => sum + (s.linearMeters ?? 0), 0);
  const planningRows = planning.data ? siteRows(planning.data.rows, site.id) : [];
  const staff = planningTotals(planningRows);

  const big = (onClick: () => void, text: string, cls = "") => <button className={`big-btn ${cls}`} onClick={onClick}>{text}</button>;

  return (
    <>
      <FairMapView
        site={site}
        siteStands={siteStands}
        stands={shownStands}
        zones={siteZones}
        categories={categories}
        pois={[]}
        overlays={overlays}
        lang={lang}
        selectedId={flow.kind === "standMenu" ? flow.stand.id : null}
        onSelect={(stand) => !placing && flow.kind !== "photo" && setFlow({ kind: "standMenu", stand })}
        draggable={flow.kind === "idle" || flow.kind === "standMenu"}
        onStandMove={(stand, p) => { store.upsertStand({ ...stand, ...p }); setToast(t.saved); }}
        onZoneSelect={(zone) => flow.kind === "idle" && setFlow({ kind: "zoneMenu", zone })}
        onMapClick={onMapClick}
        ghost={ghost}
        ghostZone={ghostZone}
        overlayEdit={photoDraft ? {
          corners: photoDraft.corners,
          onChange: (corner, p) => setFlow((f) => f.kind === "photo" && f.draft ? { ...f, draft: { ...f.draft, corners: { ...f.draft.corners, [corner]: p } } } : f),
        } : null}
        onMapReady={onMapReady}
        highlight={programHighlight}
      />

      <PrintList site={site} stands={siteStands} categories={categories} lang={lang} />
      {planning.data && <PrintPlanning rows={planning.data.rows} lang={lang} />}
      <PrintPoster fairName={fairName} fairStart={fairStart} fairEnd={fairEnd} sites={sites} program={data.program} lang={lang} />

      {toast && <div className="toast" role="status">{toast}</div>}
      {store.saveFailed && <div className="offline">{t.storageFull}</div>}

      {/* Étape « toucher la carte » : bandeau en haut, la carte reste visible. */}
      {placing && (
        <div className="org-banner">
          <p><strong>{flow.kind === "zone" ? t.tapMapZone : flow.kind === "program" ? t.tapMapProgram : t.tapMap}</strong> {ghost || ghostZone ? t.tapAgain : ""}</p>
          {flow.kind === "program" && ghost && <p className="muted small">📍 {flow.draft.placeLabel ?? t.progFree}</p>}
          <div className="row">
            {big(() => setFlow({ kind: "idle" }), t.cancel, "secondary")}
            <button
              className="big-btn"
              disabled={!(ghost || ghostZone)}
              onClick={() => {
                if (flow.kind === "stand") {
                  if (flow.moveOnly) saveStand(flow.draft);
                  else setFlow({ ...flow, step: "details" });
                } else if (flow.kind === "zone") setFlow({ ...flow, step: "size" });
                else if (flow.kind === "program") {
                  if (flow.moveOnly) saveProgram(flow.draft);
                  else setFlow({ ...flow, step: "details", draft: programDetails(flow.draft) });
                }
              }}
            >
              ✓ {t.confirmPlace}
            </button>
          </div>
        </div>
      )}

      {photoDraft && (
        <div className="org-banner">
          <p><strong>{t.adjust}</strong></p>
          <label className="slider">
            {t.transparency}
            <input
              type="range" min={0.2} max={1} step={0.05} value={photoDraft.opacity}
              onChange={(e) => setFlow({ kind: "photo", step: "adjust", draft: { ...photoDraft, opacity: Number(e.target.value) } })}
            />
          </label>
          <div className="row">
            {big(() => setFlow({ kind: "idle" }), t.cancel, "secondary")}
            {big(() => savePhoto(photoDraft), `✓ ${t.save}`)}
          </div>
        </div>
      )}

      {/* Panneau du bas : une question par écran. */}
      {!placing && !photoDraft && (
        <div className="org-panel">
          {flow.kind === "idle" && (
            <>
              <p className="summary">
                <strong>{siteStands.length}</strong> {t.sumStands} · <strong>{elec}</strong> {t.sumElec} · <strong>{barnums}</strong> {t.sumBarnum} · <strong>{meters}</strong> {t.sumMeters}
              </p>
              {tourist && tourist.touristBeds > 0 && (
                <p className="audience" title={tourist.source}>
                  📈 {t.audience(tourist.potentialTourists, Math.round(tourist.radiusM / 1000), monthName(tourist.month, lang))}{" "}
                  <span className="muted small">{t.audienceDetail(tourist.touristBeds, Math.round(tourist.occupancy * 100), tourist.communes.filter((c) => c.beds > 0).slice(0, 3).map((c) => (lang === "co" && c.nameCo) || c.nameFr).join(", "))}</span>
                </p>
              )}
              <button className={`checks-toggle${toCheck ? " warn" : ""}`} onClick={() => setShowChecks((v) => !v)}>
                🛡️ {t.checkTitle}{toCheck > 0 ? ` · ${toCheck} ${t.toCheck}` : " ✓"} {showChecks ? "▲" : "▼"}
              </button>
              {showChecks && (
                <ul className="checks">
                  {checks.map((c) => (
                    <li key={c.id} className={c.level}>
                      <span>{c.level === "warn" ? "⚠️" : c.level === "ok" ? "✅" : "ℹ️"} {c.text}</span>
                      {c.share && <button className="small-btn" onClick={shareJoinLink}>📤 {t.share}</button>}
                      {c.action && (
                        <button className="small-btn" onClick={() => setFlow({ kind: "zone", step: "place", draft: { type: c.action } })}>
                          ➕ {t.add}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <div className="row">
                {big(() => setFlow({ kind: "stand", step: "category", draft: {} }), `➕ ${t.addStand}`)}
                {big(() => setFlow({ kind: "zone", step: "type", draft: {} }), `➕ ${t.addZone}`, "secondary")}
              </div>
              <div className="row">
                {big(() => setFlow({ kind: "program", step: "list", draft: {} }), `🗓️ ${t.programBtn} (${siteProgram.length})`, "secondary")}
                {big(() => { refreshPlanning(); setFlow({ kind: "volunteers" }); },
                  `🤝 ${t.volunteersBtn}${planning.data ? ` (${staff.filled}/${staff.total})` : ""}`, "secondary")}
              </div>
              <div className="row">
                {big(() => openCommunicate(), `📣 ${t.communicate}`, "secondary")}
              </div>
              <div className="row">
                {big(
                  () => setFlow(siteOverlay
                    ? { kind: "photo", step: "adjust", draft: { url: siteOverlay.imageUrl, corners: siteOverlay, opacity: siteOverlay.opacity, id: siteOverlay.id } }
                    : { kind: "photo", step: "pick" }),
                  `🖼️ ${t.planPhoto}`, "secondary",
                )}
              </div>
              <div className="row">
                {big(() => { downloadText(standsCsv(siteStands, categories, lang), exportFileName(site.name)); setToast(t.exported); }, `📊 ${t.exportCsv}`, "secondary")}
                {big(() => window.print(), `🖨️ ${t.print}`, "secondary")}
              </div>
              <div className="row">
                {big(() => setShowQr((v) => !v), `📱 ${t.qr}`, "secondary")}
              </div>
              {showQr && (
                <div className="qr-box">
                  <QrCode text={visitorUrl(window.location.href, site.id)} size={200} title={t.qr} />
                  <p>{t.qrHint}</p>
                </div>
              )}
              <p className="muted small">{t.dragHint} · <button className="link" onClick={() => setConfirmReset(true)}>{t.resetDemo}</button></p>
              {confirmReset && (
                <div className="confirm-box" role="alertdialog" aria-label={t.resetDemo}>
                  <p>{t.confirmResetDemo}</p>
                  <div className="row">
                    {big(() => setConfirmReset(false), t.no, "secondary")}
                    {big(resetDemo, t.yesReset, "danger")}
                  </div>
                </div>
              )}
            </>
          )}

          {flow.kind === "volunteers" && (
            <>
              <h2>🤝 {t.volunteersTitle}</h2>
              {planning.error ? <p className="error">{planning.error instanceof ApiError && planning.error.status === 401 ? t.pinWrong : t.planningOffline}</p> : planning.data && (
                <>
                  <p className="summary">
                    <strong>{staff.filled}</strong>/{staff.total} {t.spotsFilled} · <strong>{staff.missing}</strong> {t.toFill}
                  </p>
                  {planningRows.length === 0 && <p className="muted">{t.noShifts}</p>}
                  <PlanningList rows={planningRows} lang={lang} />
                </>
              )}
              <div className="row">
                {big(shareJoinLink, `📤 ${t.shareJoin}`)}
              </div>
              <div className="row">
                {big(() => { if (planning.data) { downloadText(planningCsv(planning.data.rows, lang), "planning-benevoles.csv"); setToast(t.exported); } }, `📊 ${t.exportPlanning}`, "secondary")}
                {big(() => printAs("printing-planning"), `🖨️ ${t.printPlanning}`, "secondary")}
              </div>
              <div className="row">
                {big(refreshPlanning, `🔄 ${t.refresh}`, "secondary")}
                {big(() => setFlow({ kind: "idle" }), t.back, "secondary")}
              </div>
            </>
          )}

          {flow.kind === "communicate" && (
            <>
              <h2>📣 {t.communicate}</h2>
              <Choice label={t.msgKind} value={flow.msg}
                options={MESSAGE_KINDS.map((k) => ({ value: k, text: { program: t.msgProgram, volunteers: t.msgVolunteers, exhibitors: t.msgExhibitors }[k] }))}
                onChange={(v) => openCommunicate(v, flow.msgLang)} />
              <Choice label={t.msgLang} value={flow.msgLang}
                options={LANGS.map((l) => ({ value: l, text: l === "co" ? "Corsu" : l === "en" ? "English" : "Français" }))}
                onChange={(v) => openCommunicate(flow.msg, v)} />
              <label className="field">
                <span className="muted small">{t.msgHint}</span>
                <textarea className="message" rows={9} value={flow.text} onChange={(e) => setFlow({ ...flow, text: e.target.value })} />
              </label>
              <div className="row">
                {big(async () => report(await shareOrCopy({ title: fairName, text: flow.text })), `📤 ${t.share}`)}
                {big(async () => { const r = await copyText(flow.text); setToast(r === "copied" ? t.copied : t.copyFailed); }, `📋 ${t.copy}`, "secondary")}
              </div>
              <div className="row">
                {big(() => printAs("printing-poster"), `🖨️ ${t.poster}`, "secondary")}
                {big(downloadIcs, `📅 ${t.icsExport}`, "secondary")}
              </div>
              {big(() => setFlow({ kind: "idle" }), t.back, "secondary")}
            </>
          )}

          {flow.kind === "program" && flow.step === "list" && (
            <>
              <h2>🗓️ {t.programBtn}</h2>
              {siteProgram.length === 0 && <p className="muted">{t.noProgramSite}</p>}
              <ul className="program-list">
                {siteProgram.map((p) => (
                  <li key={p.id}>
                    <button onClick={() => setFlow({ kind: "program", step: "item", draft: draftFromItem(p) })}>
                      <span className="muted small">{dayLabel(p.start.slice(0, 10), lang)} · {timeLabel(p.start, lang)}</span>
                      <span>{PROGRAM_KIND_LABELS[p.kind].icon} {p.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="row">
                {big(() => setFlow({ kind: "idle" }), t.back, "secondary")}
                {big(() => setFlow({ kind: "program", step: "kind", draft: {} }), `➕ ${t.addProgram}`)}
              </div>
            </>
          )}

          {flow.kind === "program" && flow.step === "kind" && (
            <>
              <h2>{t.stepProgramKind}</h2>
              <div className="tiles">
                {PROGRAM_KINDS.map((k) => (
                  <button key={k} className="tile" onClick={() => setFlow({ ...flow, step: "place", draft: { ...flow.draft, kind: k } })}>
                    <span className="tile-icon">{PROGRAM_KIND_LABELS[k].icon}</span> {PROGRAM_KIND_LABELS[k][lang]}
                  </button>
                ))}
              </div>
              {big(() => setFlow({ kind: "program", step: "list", draft: {} }), t.cancel, "secondary")}
            </>
          )}

          {flow.kind === "program" && flow.step === "details" && (
            <form onSubmit={(e) => { e.preventDefault(); saveProgram(flow.draft); }}>
              <label className="field">
                {t.progTitle}
                <input
                  value={flow.draft.title ?? ""} maxLength={120}
                  onChange={(e) => { setError(null); setFlow({ ...flow, draft: { ...flow.draft, title: e.target.value } }); }}
                />
              </label>
              {error && <p className="error">{error}</p>}
              <p className="muted small">📍 {t.progAt} : {flow.draft.placeLabel ?? t.progFree}</p>
              <Choice label={t.progDay} value={flow.draft.day ?? null}
                options={days.map((d) => ({ value: d, text: dayLabel(d, lang) }))}
                onChange={(v) => setFlow({ ...flow, draft: { ...flow.draft, day: v } })} />
              <Choice label={t.progHour} value={flow.draft.hour ?? null}
                options={PROGRAM_HOURS.map((h) => ({ value: h, text: `${h} h` }))}
                onChange={(v) => setFlow({ ...flow, draft: { ...flow.draft, hour: v } })} />
              <Choice label={t.progMinute} value={flow.draft.minute ?? null}
                options={PROGRAM_MINUTES.map((m) => ({ value: m, text: `:${String(m).padStart(2, "0")}` }))}
                onChange={(v) => setFlow({ ...flow, draft: { ...flow.draft, minute: v } })} />
              <Choice label={t.progDuration} value={flow.draft.duration ?? null}
                options={[...new Set([...PROGRAM_DURATIONS, flow.draft.duration ?? 60])].sort((a, b) => a - b)
                  .map((m) => ({ value: m, text: m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}` }))}
                onChange={(v) => setFlow({ ...flow, draft: { ...flow.draft, duration: v } })} />
              <div className="row">
                <button type="button" className="big-btn secondary" onClick={() => setFlow({ ...flow, step: flow.draft.id ? "item" : "place" })}>{t.back}</button>
                <button type="submit" className="big-btn">✓ {t.save}</button>
              </div>
            </form>
          )}

          {flow.kind === "program" && flow.step === "item" && !flow.confirmDelete && (
            <>
              <h2>{flow.draft.kind ? PROGRAM_KIND_LABELS[flow.draft.kind].icon : ""} {flow.draft.title}</h2>
              <p className="muted">
                {flow.draft.day ? dayLabel(flow.draft.day, lang) : ""} · {timeRange(flow.draft)}
                {" · "}📍 {flow.draft.placeLabel ?? t.progFree}
              </p>
              <div className="row">
                {big(() => setFlow({ ...flow, step: "details" }), `✏️ ${t.edit}`)}
                {big(() => setFlow({ ...flow, step: "place", moveOnly: true }), `📍 ${t.move}`, "secondary")}
              </div>
              <div className="row">
                {big(() => setFlow({ ...flow, confirmDelete: true }), `🗑️ ${t.delete}`, "danger")}
                {big(() => setFlow({ kind: "program", step: "list", draft: {} }), t.back, "secondary")}
              </div>
            </>
          )}

          {flow.kind === "program" && flow.step === "item" && flow.confirmDelete && (
            <>
              <h2>{t.confirmDeleteProgram}</h2>
              <p>{flow.draft.title}</p>
              <div className="row">
                {big(() => setFlow({ ...flow, confirmDelete: false }), t.no, "secondary")}
                {big(() => { store.removeProgram(flow.draft.id!); done(t.deleted); }, t.yes, "danger")}
              </div>
            </>
          )}

          {flow.kind === "stand" && flow.step === "category" && (
            <>
              <h2>{t.stepWhat}</h2>
              <div className="tiles">
                {categories.map((c) => (
                  <button key={c.key} className="tile" style={{ borderColor: c.color }} onClick={() => setFlow({ ...flow, step: "place", draft: { ...flow.draft, category: c.key } })}>
                    <span className="dot big" style={{ background: c.color }} /> {label(c.labels, lang)}
                  </button>
                ))}
              </div>
              {big(() => setFlow({ kind: "idle" }), t.cancel, "secondary")}
            </>
          )}

          {flow.kind === "stand" && flow.step === "details" && (
            <form onSubmit={(e) => { e.preventDefault(); saveStand(flow.draft); }}>
              <label className="field">
                {t.name}
                <input
                  autoFocus value={flow.draft.name ?? ""} placeholder={t.namePh} maxLength={120}
                  onChange={(e) => { setError(null); setFlow({ ...flow, draft: { ...flow.draft, name: e.target.value } }); }}
                />
              </label>
              {error && <p className="error">{error}</p>}
              <label className="field">
                {t.slot}
                <input inputMode="numeric" value={flow.draft.slot ?? ""} maxLength={20}
                  onChange={(e) => setFlow({ ...flow, draft: { ...flow.draft, slot: e.target.value || null } })} />
              </label>
              <button type="button" className="link" onClick={() => setShowMore((v) => !v)}>{showMore ? `▲ ${t.less}` : `▼ ${t.more}`}</button>
              {showMore && (
                <div className="more">
                  <Choice label={t.meters} value={flow.draft.linearMeters ?? null}
                    options={METERS.map((m) => ({ value: m, text: `${m} m` }))}
                    onChange={(v) => setFlow({ ...flow, draft: { ...flow.draft, linearMeters: v } })} />
                  <Choice label={t.electricity} value={flow.draft.electricity ?? "none"}
                    options={ELECTRICITY.map((e) => ({ value: e, text: e === "none" ? t.none : e.toUpperCase() }))}
                    onChange={(v) => setFlow({ ...flow, draft: { ...flow.draft, electricity: v } })} />
                  <Choice label={t.barnum} value={flow.draft.barnum ?? "none"}
                    options={BARNUM.map((b) => ({ value: b, text: b === "none" ? t.none : b === "own" ? t.barnumOwn : t.barnumNeeded }))}
                    onChange={(v) => setFlow({ ...flow, draft: { ...flow.draft, barnum: v } })} />
                  <label className="field">
                    {t.demo}
                    <input value={flow.draft.demonstration ?? ""} maxLength={300}
                      onChange={(e) => setFlow({ ...flow, draft: { ...flow.draft, demonstration: e.target.value || null } })} />
                  </label>
                </div>
              )}
              <div className="row">
                <button type="button" className="big-btn secondary" onClick={() => setFlow({ ...flow, step: "place" })}>{t.back}</button>
                <button type="submit" className="big-btn">✓ {t.save}</button>
              </div>
            </form>
          )}

          {flow.kind === "zone" && flow.step === "type" && (
            <>
              <h2>{t.stepZoneType}</h2>
              <div className="tiles">
                {zoneTypes.map((z) => (
                  <button key={z} className="tile" style={{ borderColor: ZONE_COLORS[z] }} onClick={() => setFlow({ kind: "zone", step: "place", draft: { type: z } })}>
                    <span className="dot big" style={{ background: ZONE_COLORS[z] }} /> {ZONE_LABELS[z][lang]}
                  </button>
                ))}
              </div>
              {big(() => setFlow({ kind: "idle" }), t.cancel, "secondary")}
            </>
          )}

          {flow.kind === "zone" && flow.step === "size" && (
            <>
              <h2>{t.size}</h2>
              <label className="field">
                {t.zoneLabel}
                <input value={flow.draft.label ?? ""} maxLength={120}
                  onChange={(e) => setFlow({ ...flow, draft: { ...flow.draft, label: e.target.value } })} />
              </label>
              <div className="row">
                {ZONE_SIZES.map((s) => big(() => saveZone(s.radiusM), t[s.key]))}
              </div>
              {big(() => setFlow({ ...flow, step: "place" }), t.back, "secondary")}
            </>
          )}

          {flow.kind === "photo" && flow.step === "pick" && (
            <>
              <h2>{t.planPhoto}</h2>
              <p>{t.photoIntro}</p>
              <div className="row">
                <label className="big-btn">
                  📷 {t.takePhoto}
                  <input hidden type="file" accept="image/*" capture="environment" onChange={(e) => onPickPhoto(e.target.files?.[0])} />
                </label>
                <label className="big-btn secondary">
                  🖼️ {t.pickImage}
                  <input hidden type="file" accept="image/*" onChange={(e) => onPickPhoto(e.target.files?.[0])} />
                </label>
              </div>
              {big(() => setFlow({ kind: "idle" }), t.cancel, "secondary")}
            </>
          )}

          {flow.kind === "standMenu" && !flow.confirmDelete && (
            <>
              <h2>{flow.stand.slot ? `${flow.stand.slot} · ` : ""}{flow.stand.name}</h2>
              <p className="muted">{catOf(flow.stand.category) ? label(catOf(flow.stand.category)!.labels, lang) : ""}</p>
              <div className="row">
                {big(() => setFlow({ kind: "stand", step: "details", draft: { ...flow.stand } }), `✏️ ${t.edit}`)}
                {big(() => setFlow({ kind: "stand", step: "place", draft: { ...flow.stand }, moveOnly: true }), `📍 ${t.move}`, "secondary")}
              </div>
              <div className="row">
                {big(() => setFlow({ ...flow, confirmDelete: true }), `🗑️ ${t.delete}`, "danger")}
                {big(() => setFlow({ kind: "idle" }), t.back, "secondary")}
              </div>
            </>
          )}

          {flow.kind === "standMenu" && flow.confirmDelete && (
            <>
              <h2>{t.confirmDelete}</h2>
              <p>{flow.stand.name}</p>
              <div className="row">
                {big(() => setFlow({ ...flow, confirmDelete: false }), t.no, "secondary")}
                {big(() => { store.removeStand(flow.stand.id); done(t.deleted); }, t.yes, "danger")}
              </div>
            </>
          )}

          {flow.kind === "zoneMenu" && (
            <>
              <h2>{flow.confirmDelete ? t.confirmDeleteZone : flow.zone.label ?? ZONE_LABELS[flow.zone.type][lang]}</h2>
              <div className="row">
                {flow.confirmDelete
                  ? <>{big(() => setFlow({ ...flow, confirmDelete: false }), t.no, "secondary")}{big(() => { store.removeZone(flow.zone.id); done(t.deleted); }, t.yes, "danger")}</>
                  : <>{big(() => setFlow({ ...flow, confirmDelete: true }), `🗑️ ${t.delete}`, "danger")}{big(() => setFlow({ kind: "idle" }), t.back, "secondary")}</>}
              </div>
            </>
          )}

        </div>
      )}

      {photoDraft && siteOverlay && (
        <button className="remove-photo" onClick={() => { store.setOverlay(site.id, null); done(t.deleted); }}>{t.removePhoto}</button>
      )}
    </>
  );
}

/** Postes d'un site, regroupés par créneau : places pourvues, prénoms, manques. */
function PlanningList({ rows, lang }: { rows: PlanningRow[]; lang: Lang }) {
  const t = ORG[lang];
  return (
    <div className="planning">
      {VOLUNTEER_TIME_SLOTS.filter((slot) => rows.some((r) => r.shift.timeSlot === slot)).map((slot) => (
        <section key={slot}>
          <h3>{SLOT_LABELS[slot][lang]}</h3>
          {rows.filter((r) => r.shift.timeSlot === slot).map((r) => (
            <article key={r.shift.id} className={`planning-row${r.missing > 0 ? " missing" : ""}`} data-shift={r.shift.id}>
              <div className="planning-head">
                <strong>{r.shift.title}</strong>
                <span className="planning-count">{r.filled}/{r.shift.spotsTotal}</span>
              </div>
              <span className="muted small">{r.shift.zone}</span>
              <div className="bar" aria-hidden><span style={{ width: `${(100 * r.filled) / r.shift.spotsTotal}%` }} /></div>
              <p className="names">
                {r.volunteers.map((v) => <span key={v.acceptedAt + v.firstName} className="name-chip">{v.firstName}</span>)}
                {r.offApp > 0 && <span className="muted small">+{r.offApp} {t.offApp}</span>}
              </p>
              {r.missing > 0 && <p className="planning-missing">{r.missing} {t.toFill}</p>}
            </article>
          ))}
        </section>
      ))}
    </div>
  );
}

/** Feuille A4 du planning (toute la foire), imprimée seulement via « Imprimer le planning ». Cases vides à remplir à la main. */
function PrintPlanning({ rows, lang }: { rows: PlanningRow[]; lang: Lang }) {
  const t = ORG[lang];
  return (
    <div className="print-planning">
      <h2>{t.volunteersTitle}</h2>
      <table>
        <thead><tr><th>{t.printSlot}</th><th>{t.printPost}</th><th>{t.progAt}</th><th>{t.printVolunteers}</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.shift.id}>
              <td>{SLOT_LABELS[r.shift.timeSlot][lang]}</td>
              <td><strong>{r.shift.title}</strong><br />{r.filled}/{r.shift.spotsTotal}</td>
              <td>{r.shift.zone}</td>
              <td>
                {r.volunteers.map((v) => v.firstName).join(", ")}
                {r.offApp > 0 && ` (+${r.offApp} ${t.offApp})`}
                {Array.from({ length: r.missing }, (_, i) => <span key={i} className="blank">☐ {t.freeSpot} ________</span>)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Affiche A4 : titre, dates, lieux, programme jour par jour, plan du site et QR code vers l'application. */
function PrintPoster({ fairName, fairStart, fairEnd, sites, program, lang }: {
  fairName: string; fairStart: string; fairEnd: string; sites: FairSite[]; program: ProgramItem[]; lang: Lang;
}) {
  const t = ORG[lang];
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? "";
  return (
    <div className="print-poster">
      <h1>{fairName}</h1>
      <p className="poster-when">{fairDates(fairStart, fairEnd, lang)} · {sites.map((s) => s.name).join(" · ")}</p>
      <h2>{t.posterProgram}</h2>
      <div className="poster-days">
        {programDays(program).map((d) => (
          <section key={d}>
            <h3>{dayLabel(d, lang)}</h3>
            <ul>
              {sortProgram(program.filter((p) => p.start.startsWith(d))).map((p) => (
                <li key={p.id}><strong>{timeLabel(p.start, lang)}</strong> {PROGRAM_KIND_LABELS[p.kind].icon} {p.title} <span>· {siteName(p.siteId)}</span></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="poster-qr">
        <QrCode text={new URL("/#programme", window.location.href).href} size={150} title={STRINGS[lang].program} />
        <p>{t.posterScan}</p>
      </div>
    </div>
  );
}

/** Choix par gros boutons plutôt qu'une liste déroulante. */
function Choice<T extends string | number>({ label: text, value, options, onChange }: {
  label: string; value: T | null; options: { value: T; text: string }[]; onChange: (v: T) => void;
}) {
  return (
    <fieldset className="choice">
      <legend>{text}</legend>
      {options.map((o) => (
        <button type="button" key={String(o.value)} className={o.value === value ? "on" : ""} onClick={() => onChange(o.value)}>{o.text}</button>
      ))}
    </fieldset>
  );
}

/** Liste des stands, visible uniquement à l'impression (sous le plan), pour l'affichage le jour J. */
function PrintList({ site, stands, categories, lang }: { site: FairSite; stands: Stand[]; categories: CategoryDef[]; lang: Lang }) {
  const t = ORG[lang];
  const sorted = [...stands].sort((a, b) => compareSlots(a.slot, b.slot) || a.name.localeCompare(b.name, "fr"));
  return (
    <section className="print-only print-list">
      <div className="print-head">
        <div>
          <h2>{site.name} · {stands.length} {t.sumStands}</h2>
          <p>{t.qrPrint}</p>
        </div>
        <QrCode text={visitorUrl(window.location.href, site.id)} size={110} title={t.qr} />
      </div>
      <table>
        <thead><tr><th>N°</th><th>{t.name}</th><th>{t.electricity}</th><th>{t.barnum}</th></tr></thead>
        <tbody>
          {sorted.map((s) => {
            const cat = categories.find((c) => c.key === s.category);
            return (
              <tr key={s.id}>
                <td>{s.slot ? shortSlot(s.slot) : "–"}</td>
                <td><span className="dot" style={{ background: cat?.color }} /> {s.name}{cat ? ` · ${label(cat.labels, lang)}` : ""}</td>
                <td>{s.electricity === "none" ? "" : s.electricity.replace("v", " V")}</td>
                <td>{s.barnum === "needed" ? t.barnumNeeded : s.barnum === "own" ? t.barnumOwn : ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

const monthName = (m: number, lang: Lang) =>
  new Date(2027, m - 1, 1).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { month: "long" });
