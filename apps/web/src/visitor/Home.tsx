/** Accueil visiteur (maquette « Explorer ») : la foire, ce qui se passe maintenant, et les accès rapides. */
import { nowAndNext, type Lang, type ProgramItem } from "@fierelink/shared";
import { fairDates } from "../communication";
import { timeLabel } from "../components/ProgramView";
import { Icon, NavCard } from "../components/Icon";
import type { DemoFair } from "../demoFair";
import { VIS } from "./visitorI18n";

interface Props {
  fair: DemoFair;
  program: ProgramItem[];
  now: string;
  lang: Lang;
  hasPass: boolean;
  onProgram: () => void;
  onMap: () => void;
  onAround: () => void;
  onWeather: () => void;
  onJoin: () => void;
  onPro: () => void;
}

export function Home({ fair, program, now, lang, hasPass, onProgram, onMap, onAround, onWeather, onJoin, onPro }: Props) {
  const v = VIS[lang];
  const { now: live, next } = nowAndNext(program, now, 1);
  const highlight = live[0] ?? next[0];
  const siteName = (id: string) => fair.sites.find((s) => s.id === id)?.name ?? "";

  return (
    <div className="page home stagger">
      <div className="slot-img"><img src="/hero-corse.svg" alt="" /></div>
      <div>
        <p className="kick">{v.explore}</p>
        <h2 className="page-title">{fair.name}</h2>
      </div>
      <div className="tags">
        <span className="tag g"><Icon name="cal" />{fairDates(fair.startDate, fair.endDate, lang)}</span>
        {fair.sites.map((s) => <span key={s.id} className="tag c"><Icon name="pin" />{s.name}</span>)}
      </div>
      <div className="box">
        <p className="kick">{live[0] ? v.nowLabel : v.nextLabel}</p>
        {highlight ? (
          <>
            <h3>{highlight.title}</h3>
            <p>{timeLabel(highlight.start, lang)} – {timeLabel(highlight.end, lang)} · {siteName(highlight.siteId)}</p>
          </>
        ) : <p>{v.noneNow}</p>}
      </div>
      <button className="cta" onClick={onProgram}>{v.discover} <Icon name="arr" /></button>
      <button className="cta o" onClick={onMap}>{v.exploreMap} <Icon name="map" /></button>
      <NavCard icon="compass" title={v.aroundTitle} sub={v.aroundSub} onClick={onAround} />
      <NavCard icon="sun" title={v.weatherTitle} sub={v.weatherSub} onClick={onWeather} />
      <NavCard icon="users" title={hasPass ? v.passTitle : v.volunteerTitle} sub={hasPass ? v.passSub : v.volunteerSub} onClick={onJoin} className="join-card" />
      <button className="text-link" onClick={onPro}><Icon name="lock" /><span>{v.proLink} <b>{v.pro}</b></span></button>
    </div>
  );
}
