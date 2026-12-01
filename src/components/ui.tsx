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
  <section className={`bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 ${className}`}>
    {(title || action) && (
      <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100">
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
