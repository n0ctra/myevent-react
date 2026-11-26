import { Dialog, DialogPanel, DialogTitle, Description } from '@headlessui/react';

/**
 * Diálogo de confirmación con Headless UI (librería de componentes sin estilos):
 * aporta foco atrapado, cierre con Escape, rol de diálogo y aria-labelledby.
 * El aspecto lo seguimos controlando con las clases del proyecto.
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  pendingLabel = 'Procesando…',
  pending = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog open={open} onClose={pending ? () => {} : onCancel} className="relative z-[60]">
      <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
          <div className="flex items-start gap-3 mb-4">
            <span className="material-symbols-outlined text-red-600 bg-red-50 rounded-full p-2">
              delete
            </span>
            <div>
              <DialogTitle className="font-display text-lg text-on-surface">{title}</DialogTitle>
              <Description className="text-sm text-on-surface-variant mt-1">{description}</Description>
            </div>
          </div>

          {error && (
            <p role="alert" className="mb-4 p-3 rounded-xl bg-red-50 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={pending}
              className="px-5 py-2.5 rounded-full text-sm text-on-surface bg-surface-container hover:bg-surface-container-high disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={pending}
              className="px-5 py-2.5 rounded-full text-sm text-white bg-red-600 hover:bg-red-700 shadow-md disabled:opacity-60 disabled:cursor-wait"
            >
              {pending ? pendingLabel : confirmLabel}
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
