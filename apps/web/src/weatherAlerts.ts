/**
 * Alertes météo pour l'organisateur : barnums et vent, chaleur, pluie, risque incendie en forêt.
 * Seuils indicatifs : ils servent à déclencher une vérification, pas à remplacer
 * les consignes officielles (Météo-France, préfecture, services d'incendie et de secours).
 * En mode « climate » (foire lointaine), ce sont des repères tirés de l'an dernier : niveau « info » seulement.
 */
import type { FairSite, FairWeather, Lang, WeatherDay } from "@fierelink/shared";
import type { CheckItem } from "./logistics";
import { localeOf } from "./lib";

export const GUST_WARN = 60; // km/h
export const GUST_INFO = 40;
export const HEAT_WARN = 32; // °C
export const HEAT_INFO = 28;
export const RAIN_PROB = 60; // %
export const RAIN_MM = 5;
/** Combinaison chaleur + air sec + vent : conditions favorables aux départs de feu. */
export const FIRE = { tMax: 30, humidityMax: 30, gust: 40 };
const FIRE_SEASON = [6, 7, 8, 9]; // juin à septembre

const T = {
  fr: {
    lastYear: "L'an dernier aux mêmes dates : ",
    gustWarn: (v: number, d: string) => `Rafales jusqu'à ${v} km/h${d} : lester solidement les barnums et prévoir de les replier si le vent forcit.`,
    gustInfo: (v: number, d: string) => `Rafales jusqu'à ${v} km/h${d} : lester les barnums.`,
    heatWarn: (v: number, d: string) => `Fortes chaleurs, jusqu'à ${v} °C${d} : eau, ombre et poste de secours bien visible.`,
    heatInfo: (v: number, d: string) => `Chaleur, jusqu'à ${v} °C${d} : prévoir de l'eau et de l'ombre.`,
    rain: (d: string) => `Pluie probable${d} : abris pour le public, branchements électriques protégés.`,
    fireWarn: (d: string) => `Conditions favorables aux feux${d} (chaleur, air sec, vent) : aucune flamme hors des stands cuisine prévus, extincteurs aux stands cuisine, vérifier le niveau de risque du jour auprès de la préfecture.`,
    fireSeason: "Site en forêt en été : l'emploi du feu est réglementé et l'accès aux massifs peut être restreint les jours de risque élevé. Vérifier le niveau de risque la veille et le matin.",
    calm: "Pas d'alerte météo sur la période.",
  },
  en: {
    lastYear: "Same dates last year: ",
    gustWarn: (v: number, d: string) => `Gusts up to ${v} km/h${d}: weigh gazebos down firmly and be ready to fold them if the wind picks up.`,
    gustInfo: (v: number, d: string) => `Gusts up to ${v} km/h${d}: weigh gazebos down.`,
    heatWarn: (v: number, d: string) => `Heatwave, up to ${v} °C${d}: water, shade and a clearly visible first-aid post.`,
    heatInfo: (v: number, d: string) => `Hot, up to ${v} °C${d}: plan water and shade.`,
    rain: (d: string) => `Rain likely${d}: shelter for visitors, protect electrical connections.`,
    fireWarn: (d: string) => `Fire-prone conditions${d} (heat, dry air, wind): no open flame outside the planned food stalls, extinguishers at food stalls, check the day's risk level with the prefecture.`,
    fireSeason: "Forest site in summer: fire use is regulated and access to the massif may be restricted on high-risk days. Check the risk level the day before and in the morning.",
    calm: "No weather alert for the period.",
  },
  co: {
    lastYear: "L'annu passatu à e listesse date : ",
    gustWarn: (v: number, d: string) => `Raffiche sin'à ${v} km/h${d} : zavurrà bè e tende è prevede di piegalle s'ellu cresce u ventu.`,
    gustInfo: (v: number, d: string) => `Raffiche sin'à ${v} km/h${d} : zavurrà e tende.`,
    heatWarn: (v: number, d: string) => `Calore forte, sin'à ${v} °C${d} : acqua, ombra è postu di succorsu bè visibile.`,
    heatInfo: (v: number, d: string) => `Calore, sin'à ${v} °C${d} : prevede acqua è ombra.`,
    rain: (d: string) => `Pioggia probabile${d} : ripari per u publicu, cunnessioni elettriche prutette.`,
    fireWarn: (d: string) => `Cundizioni favurevule à i fochi${d} (calore, aria secca, ventu) : nisuna fiara fora di i banchi di cucina previsti, estintori à i banchi di cucina, verificà u livellu di risicu di u ghjornu à a prefettura.`,
    fireSeason: "Situ in furesta d'estate : l'usu di u focu hè regulamentatu è l'accessu à i massicci pò esse limitatu i ghjorni di risicu altu. Verificà u livellu di risicu a vigilia è a mane.",
    calm: "Nisuna alerta di tempu per u periodu.",
  },
  it: {
    lastYear: "Stesse date l'anno scorso: ",
    gustWarn: (v: number, d: string) => `Raffiche fino a ${v} km/h${d}: zavorrare bene i gazebo ed essere pronti a chiuderli se il vento aumenta.`,
    gustInfo: (v: number, d: string) => `Raffiche fino a ${v} km/h${d}: zavorrare i gazebo.`,
    heatWarn: (v: number, d: string) => `Caldo intenso, fino a ${v} °C${d}: acqua, ombra e un posto di primo soccorso ben visibile.`,
    heatInfo: (v: number, d: string) => `Caldo, fino a ${v} °C${d}: prevedere acqua e ombra.`,
    rain: (d: string) => `Pioggia probabile${d}: ripari per il pubblico, proteggere i collegamenti elettrici.`,
    fireWarn: (d: string) => `Condizioni favorevoli agli incendi${d} (caldo, aria secca, vento): nessuna fiamma fuori dai banchi cucina previsti, estintori ai banchi cucina, verificare il livello di rischio del giorno presso la prefettura.`,
    fireSeason: "Sito nel bosco d'estate: l'uso del fuoco è regolamentato e l'accesso ai massicci può essere limitato nei giorni ad alto rischio. Verificare il livello di rischio il giorno prima e la mattina.",
    calm: "Nessuna allerta meteo per il periodo.",
  },
} satisfies Record<Lang, unknown>;

const max = (days: WeatherDay[], f: (d: WeatherDay) => number | null | undefined) => {
  let best: { v: number; day: WeatherDay } | null = null;
  for (const d of days) { const v = f(d); if (v != null && (!best || v > best.v)) best = { v, day: d }; }
  return best;
};

export function weatherAlerts(weather: FairWeather | null | undefined, site: Pick<FairSite, "forest">, fairStart: string, lang: Lang): CheckItem[] {
  const t = T[lang];
  const items: CheckItem[] = [];
  const forecast = weather?.kind === "forecast";
  const days = weather?.days ?? [];
  const level = (l: "warn" | "info") => (forecast ? l : "info");
  const prefix = forecast ? "" : t.lastYear;
  // Jour concerné, seulement en prévision (en repère « l'an dernier », les dates ne sont pas celles de la foire).
  const when = (d: WeatherDay) =>
    forecast ? ` (${new Date(`${d.date}T12:00:00`).toLocaleDateString(localeOf(lang), { weekday: "long", day: "numeric" })})` : "";

  const gust = max(days, (d) => d.windGustMax);
  if (gust && gust.v >= GUST_WARN) items.push({ id: "gust", level: level("warn"), text: prefix + t.gustWarn(Math.round(gust.v), when(gust.day)) });
  else if (gust && gust.v >= GUST_INFO) items.push({ id: "gust", level: "info", text: prefix + t.gustInfo(Math.round(gust.v), when(gust.day)) });

  const heat = max(days, (d) => d.tMax);
  if (heat && heat.v >= HEAT_WARN) items.push({ id: "heat", level: level("warn"), text: prefix + t.heatWarn(Math.round(heat.v), when(heat.day)) });
  else if (heat && heat.v >= HEAT_INFO) items.push({ id: "heat", level: "info", text: prefix + t.heatInfo(Math.round(heat.v), when(heat.day)) });

  const rainy = days.find((d) => (d.precipProbability ?? 0) >= RAIN_PROB || (d.precipMm ?? 0) >= RAIN_MM);
  if (rainy) items.push({ id: "rain", level: level("warn"), text: prefix + t.rain(when(rainy)) });

  if (site.forest) {
    const fireDay = days.find((d) =>
      (d.tMax ?? -99) >= FIRE.tMax && (d.humidityMin ?? 100) <= FIRE.humidityMax && (d.windGustMax ?? 0) >= FIRE.gust);
    if (fireDay) items.push({ id: "fire", level: level("warn"), text: prefix + t.fireWarn(when(fireDay)) });
    const month = Number(fairStart.slice(5, 7));
    if (FIRE_SEASON.includes(month)) items.push({ id: "fireSeason", level: "info", text: t.fireSeason });
  }

  if (forecast && days.length > 0 && items.every((i) => i.id === "fireSeason")) {
    items.push({ id: "calm", level: "ok", text: t.calm });
  }
  return items;
}
