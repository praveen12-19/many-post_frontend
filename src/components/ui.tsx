import React from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';

export const inputClass =
  'w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition disabled:bg-slate-50 disabled:text-slate-400';

export const labelClass = 'block text-xs font-medium text-slate-600 mb-1.5';

export const Card: React.FC<{
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, action, children, className = '' }) => (
  <section className={`bg-white rounded-xl border border-slate-200/80 shadow-sm p-3.5 sm:p-5 ${className}`}>
    {(title || action) && (
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 pb-2 mb-2.5 sm:pb-3 sm:mb-4 border-b border-slate-100">
        {title && <h2 className="text-sm font-semibold text-slate-800">{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </section>
);

export const StatusAlert: React.FC<{
  type: 'success' | 'error';
  message: string;
}> = ({ type, message }) => {
  const isSuccess = type === 'success';
  return (
    <div
      className={`px-4 py-3 rounded-xl border flex items-center gap-2.5 text-sm font-medium ${
        isSuccess
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-rose-50 border-rose-200 text-rose-800'
      }`}
    >
      {isSuccess ? (
        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
      ) : (
        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl border border-slate-200 space-y-4">
        <div>
          <h3 id="confirm-modal-title" className="text-base font-semibold text-slate-900">
            {title}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium shadow-sm transition"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
