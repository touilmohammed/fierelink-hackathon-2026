/** Partage : feuille de partage du téléphone si elle existe, sinon copie dans le presse-papiers. */
export async function shareOrCopy(data: { title: string; text: string; url?: string }): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (navigator.share) {
    try { await navigator.share(data); return "shared"; }
    catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; }
  }
  return copyText(data.url && !data.text.includes(data.url) ? `${data.text} ${data.url}` : data.text);
}

/**
 * Copie dans le presse-papiers. navigator.clipboard n'existe qu'en contexte sécurisé (HTTPS) :
 * en HTTP sur le Wi-Fi local, on passe par l'ancienne méthode (zone de texte + execCommand).
 */
export async function copyText(text: string): Promise<"copied" | "failed"> {
  try {
    if (navigator.clipboard) { await navigator.clipboard.writeText(text); return "copied"; }
  } catch { /* on tente l'ancienne méthode */ }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok ? "copied" : "failed";
  } catch {
    return "failed";
  }
}
