/** Marque FiereLink de la maquette : pastille du logo + nom, avec le titre de la page (foire, parcours…). */
export function Mark({ size = 44 }: { size?: number }) {
  return <span className="mark" style={{ width: size, height: size }}><img src="/icon-192.png" alt="" width={size} height={size} /></span>;
}

export function Brand({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="brand">
      <Mark />
      <div className="brand-text">
        <span className="brand-name">FIERE LINK</span>
        <h1>{title}</h1>
        {sub && <p className="muted small">{sub}</p>}
      </div>
    </div>
  );
}
