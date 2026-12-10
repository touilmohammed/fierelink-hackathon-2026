/** Partage : feuille de partage du téléphone si elle existe, sinon copie dans le presse-papiers. */
export async function shareOrCopy(data: { title: string; text: string; url?: string }): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (navigator.share) {
    try { await navigator.share(data); return "shared"; }
    catch (e) { if ((e as Error).name === "AbortError") return "cancelled"; }
  }
  return copyText(data.url && !data.text.includes(data.url) ? `${data.text} ${data.url}` : data.text);
}

export async function copyText(text: string): Promise<"copied" | "failed"> {
  try { await navigator.clipboard.writeText(text); return "copied"; }
  catch { return "failed"; }
}
