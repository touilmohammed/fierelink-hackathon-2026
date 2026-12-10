/**
 * QR code généré localement (aucun service externe, fonctionne hors ligne).
 * Le SVG est produit par la bibliothèque à partir du texte : pas de contenu utilisateur interprété comme HTML.
 */
import qrcode from "qrcode-generator";
import { useMemo } from "react";

export function QrCode({ text, size = 160, title }: { text: string; size?: number; title: string }) {
  const svg = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [text]);
  return <div className="qr" role="img" aria-label={title} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />;
}
