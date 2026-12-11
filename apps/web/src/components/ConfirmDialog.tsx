import { useEffect, useRef } from "react";

interface Props {
  title: string;
  detail?: string;
  cancelLabel: string;
  confirmLabel: string;
  confirmStyle?: "primary" | "danger";
  className?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({ title, detail, cancelLabel, confirmLabel, confirmStyle = "danger", className = "", onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className={("confirm-box " + className).trim()} aria-label={title} onCancel={(event) => {
      event.preventDefault();
      onCancel();
    }}>
      <h2>{title}</h2>
      {detail && <p>{detail}</p>}
      <div className="row">
        <button type="button" className="big-btn secondary" onClick={onCancel} autoFocus>{cancelLabel}</button>
        <button type="button" className={confirmStyle === "danger" ? "big-btn danger" : "big-btn"} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </dialog>
  );
}
