import { useEffect, useRef } from "react";

interface Props {
  title: string;
  detail?: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({ title, detail, cancelLabel, confirmLabel, onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className="confirm-box" aria-label={title} onCancel={(event) => {
      event.preventDefault();
      onCancel();
    }}>
      <h2>{title}</h2>
      {detail && <p>{detail}</p>}
      <div className="row">
        <button type="button" className="big-btn secondary" onClick={onCancel} autoFocus>{cancelLabel}</button>
        <button type="button" className="big-btn danger" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </dialog>
  );
}
