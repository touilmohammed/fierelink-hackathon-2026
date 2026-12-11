/**
 * Base des dialogues visiteur : <dialog> natif ouvert en modal (le reste de la page devient inerte).
 * Échap, clic sur le fond, focus gardé dans la boîte (Tab boucle), focus initial sur [data-autofocus], rendu au bouton d'origine,
 * ouverture et fermeture animées (opacity et transform, coupées par prefers-reduced-motion).
 */
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useAnimatedClose } from "../motion";

interface Props {
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** Boutons du bas ; reçoivent `close` pour fermer avec l'animation. */
  actions: (close: () => void) => ReactNode;
  className?: string;
  /** Pour aria-controls du bouton qui ouvre la boîte. */
  id?: string;
}

const FOCUSABLE = "button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])";

export function Dialog({ title, onClose, children, actions, className, id }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { closing, close } = useAnimatedClose(onClose);

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (dialog && !dialog.open) dialog.showModal();
    // showModal place le focus sur le premier élément : on le pose sur l'action principale si elle est marquée.
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      dialog?.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  /** Tab et Maj+Tab restent dans la boîte. */
  const trapTab = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Tab" || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (items.length === 0) return;
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  return (
    <dialog ref={ref} id={id} className={`fl-dialog${className ? ` ${className}` : ""}`} aria-modal="true" aria-labelledby={titleId}
      data-closing={closing || undefined}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onKeyDown={trapTab}
      onClick={(event) => { if (event.target === ref.current) close(); }}>
      <div className="fl-dialog-body">
        <h2 id={titleId}>{title}</h2>
        {children}
        <div className="fl-dialog-actions">{actions(close)}</div>
      </div>
    </dialog>
  );
}
