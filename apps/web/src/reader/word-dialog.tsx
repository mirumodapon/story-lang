import { useEffect, useRef, type ReactNode } from "react";

import { t } from "../i18n/messages";

export interface WordDialogProps {
  readonly labelledBy: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export function WordDialog({ labelledBy, onClose, children }: WordDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog !== null && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-bottom sm:modal-middle"
      aria-labelledby={labelledBy}
      onClose={onClose}
    >
      <div className="modal-box bg-[var(--color-popup)] pb-8">
        {children}
        <div className="modal-action">
          <form method="dialog">
            <button type="submit" className="btn btn-ghost">
              {t("word.close")}
            </button>
          </form>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="submit" tabIndex={-1}>
          {t("word.close")}
        </button>
      </form>
    </dialog>
  );
}
