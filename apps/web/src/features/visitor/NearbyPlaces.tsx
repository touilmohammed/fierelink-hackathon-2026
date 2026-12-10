import type { Lang, Poi } from "@fierelink/shared";
import { STRINGS } from "../../i18n";
import { Icon } from "../../components/Icon";

const noPlaces = {
  fr: "Aucun lieu répertorié dans les environs.",
  co: "Nisun locu arregistratu in i dintorni.",
  en: "No places listed nearby.",
  it: "Nessun luogo segnalato nei dintorni.",
};

interface Props {
  lang: Lang;
  places?: Poi[];
  loading: boolean;
  unavailable: boolean;
  onSelect: (place: Poi) => void;
}

export function NearbyPlaces({ lang, places, loading, unavailable, onSelect }: Props) {
  const t = STRINGS[lang];
  if (loading || unavailable || !places?.length) {
    return <p className="visitor-poi-status muted small" role="status">
      {loading ? t.loading : unavailable ? t.unavailable : noPlaces[lang]}
    </p>;
  }
  return (
    <details className="visitor-pois">
      <summary>{t.around} ({places.length})</summary>
      <ul>
        {places.map((place) => (
          <li key={place.id}>
            <button type="button" className="link" onClick={() => onSelect(place)}>
              <Icon name="pin" /> {place.name}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
