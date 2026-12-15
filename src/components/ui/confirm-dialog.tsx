import { AlertTriangle, Check, X } from "lucide-react";
import { BigButton } from "./big-button";
import { useTranslation } from "@/src/i18n/LanguageContext";

interface ConfirmDialogProps {
  open: boolean;
  title?: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation();

  if (!open) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="unicase-confirm-title"
      aria-describedby="unicase-confirm-desc"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E22]/70 p-4"
    >
      <div className="w-full max-w-md min-w-0 rounded-2xl border-2 border-[#B5301B] bg-white p-6 shadow-xl space-y-5 text-[#0B2E22]">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#FDF1EE] border-2 border-[#B5301B] text-[#B5301B]">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <h2
              id="unicase-confirm-title"
              className="text-[1.35rem] font-bold text-[#0B2E22]"
            >
              {title || t.confirmDialog.title}
            </h2>
          </div>
        </div>

        <p
          id="unicase-confirm-desc"
          className="text-[1rem] text-[#0B2E22] leading-relaxed break-words"
        >
          {description}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <BigButton
            type="button"
            variant="coral"
            disabled={busy}
            onClick={onConfirm}
            className="sm:flex-1"
          >
            <Check aria-hidden="true" />
            <span>{confirmLabel}</span>
          </BigButton>
          <BigButton
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onCancel}
            className="sm:flex-1"
          >
            <X aria-hidden="true" />
            <span>{cancelLabel || t.common.cancel}</span>
          </BigButton>
        </div>
      </div>
    </div>
  );
}
