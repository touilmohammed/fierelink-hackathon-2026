import { useId } from "react";

interface Props {
  label: string;
  sites: readonly { id: string; name: string }[];
  value: string;
  onChange: (siteId: string) => void;
}

export function SiteSelector({ label, sites, value, onChange }: Props) {
  const name = useId();

  return (
    <fieldset className="site-selector">
      <legend>{label}</legend>
      <div className="site-selector-options">
        {sites.map((site) => (
          <label key={site.id} className="site-selector-option">
            <input className="visually-hidden" type="radio" name={name} value={site.id}
              checked={site.id === value} onChange={() => onChange(site.id)} />
            <span>{site.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
