import { t } from "../i18n/messages";

export interface UpdateToastProps {
  readonly needRefresh: boolean;
  readonly offlineReady: boolean;
  readonly onUpdate: () => void;
  readonly onDismiss: () => void;
}

export function UpdateToast({ needRefresh, offlineReady, onUpdate, onDismiss }: UpdateToastProps) {
  if (!needRefresh && !offlineReady) return null;
  return (
    <div
      className="toast toast-end toast-bottom z-50 mb-[calc(3.75rem+env(safe-area-inset-bottom))] sm:mb-0"
      role="status"
    >
      <div className="word-popover flex items-center gap-3 rounded-box px-4 py-3">
        <p className="text-sm">{needRefresh ? t("update.available") : t("update.offlineReady")}</p>
        {needRefresh ? (
          <button type="button" className="btn btn-primary btn-sm" onClick={onUpdate}>
            {t("update.reload")}
          </button>
        ) : null}
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDismiss}>
          {needRefresh ? t("update.dismiss") : t("word.close")}
        </button>
      </div>
    </div>
  );
}
