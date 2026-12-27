import React from "react";
import { Link } from "react-router-dom";

const BUTTON_BASE = "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-button font-label text-label-lg transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

export const BUTTON_VARIANTS = {
  primary: "bg-primary text-on-primary hover:bg-secondary",
  secondary: "bg-secondary text-on-secondary hover:bg-primary",
  outline: "border border-outline-strong bg-surface text-primary hover:bg-surface-subtle",
  ghost: "text-on-surface-variant hover:bg-surface-subtle hover:text-on-surface",
  danger: "bg-danger text-on-primary hover:bg-danger/90",
};

export const Button = ({ children, variant = "primary", className = "", ...props }) => (
  <button className={`${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${className}`} {...props}>
    {children}
  </button>
);

export const ButtonLink = ({ children, variant = "primary", className = "", ...props }) => (
  <Link className={`${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${className}`} {...props}>
    {children}
  </Link>
);

export const Input = ({ label, error, className = "", containerClassName = "", ...props }) => (
  <div className={`flex flex-col gap-1.5 w-full ${containerClassName}`}>
    {label && <span className="font-label text-label-md text-on-surface">{label}</span>}
    <input className={`field ${error ? "border-danger focus:ring-danger-container" : ""} ${className}`} {...props} />
    {error && <span className="text-danger font-body text-body-sm">{error}</span>}
  </div>
);

export const Select = ({ label, error, children, className = "", containerClassName = "", ...props }) => (
  <div className={`flex flex-col gap-1.5 w-full ${containerClassName}`}>
    {label && <span className="font-label text-label-md text-on-surface">{label}</span>}
    <select className={`field appearance-none ${error ? "border-danger focus:ring-danger-container" : ""} ${className}`} {...props}>
      {children}
    </select>
    {error && <span className="text-danger font-body text-body-sm">{error}</span>}
  </div>
);

export const Card = ({ children, className = "", ...props }) => (
  <div className={`bg-surface border border-outline rounded-card p-6 ${className}`} {...props}>
    {children}
  </div>
);

export const Badge = ({ children, variant = "neutral", className = "" }) => {
  const variants = {
    neutral: "bg-surface-subtle text-on-surface-variant",
    success: "bg-success-container text-on-success-container",
    warning: "bg-warning-container text-on-warning-container",
    danger: "bg-danger-container text-on-danger-container",
    primary: "bg-primary-container text-on-primary-container",
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

export const Table = ({ headers, children, className = "" }) => (
  <div className={`w-full overflow-x-auto border border-outline rounded-card ${className}`}>
    <table className="w-full text-left border-collapse">
      <thead className="bg-surface-subtle border-b border-outline">
        <tr>
          {headers.map((h, i) => (
            <th key={i} className="px-4 py-3 font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-outline bg-surface">
        {children}
      </tbody>
    </table>
  </div>
);

export const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/40 backdrop-blur-sm animate-surface-enter">
      <div className="bg-surface w-full max-w-lg rounded-card shadow-xl border border-outline overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline">
          <h3 className="font-headline text-title-lg text-on-surface">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-sm hover:bg-surface-subtle text-on-surface-variant hover:text-on-surface">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = "Konfirmasi",
  message,
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  variant = "danger",
  loading = false,
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-on-background/40 backdrop-blur-sm animate-surface-enter">
      <div className="bg-surface w-full max-w-md rounded-card shadow-xl border border-outline overflow-hidden" role="dialog" aria-modal="true" aria-label={title}>
        <div className="px-6 py-5">
          <h3 className="font-headline text-title-lg text-on-surface">{title}</h3>
          {message && <p className="mt-2 font-body text-body-md text-on-surface-variant">{message}</p>}
        </div>
        <div className="px-6 py-4 border-t border-outline flex justify-end gap-3 bg-surface-subtle">
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>{cancelLabel}</Button>
          <Button type="button" variant={variant} onClick={onConfirm} disabled={loading}>
            {loading ? "Memproses..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export const Pagination = ({ current, total, onPageChange }) => (
  <div className="flex items-center justify-center gap-2">
    <button onClick={() => onPageChange(current - 1)} disabled={current === 1} className="p-2 rounded-button border border-outline-strong hover:bg-surface-subtle disabled:opacity-30 cursor-pointer">
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
    </button>
    <span className="font-label text-label-md text-on-surface">Halaman {current} dari {total}</span>
    <button onClick={() => onPageChange(current + 1)} disabled={current === total} className="p-2 rounded-button border border-outline-strong hover:bg-surface-subtle disabled:opacity-30 cursor-pointer">
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
    </button>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, children }) => (
  <div className="flex flex-col items-center justify-center py-12 px-6 text-center bg-surface border border-dashed border-outline-strong rounded-card">
    {Icon && <Icon className="w-12 h-12 text-outline-strong mb-4" />}
    <h3 className="font-headline text-title-lg text-on-surface mb-1">{title}</h3>
    <p className="font-body text-body-md text-on-surface-variant max-w-sm mb-6">{description}</p>
    {children}
  </div>
);

export const Toast = ({ message, variant = "success", onClose }) => (
  <div className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-4 py-3 rounded-card shadow-lg animate-surface-enter ${
    variant === "success" ? "bg-success text-on-primary" : "bg-danger text-on-primary"
  }`}>
    <span className="font-label text-label-md">{message}</span>
    {onClose && (
      <button onClick={onClose} className="hover:opacity-80"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
    )}
  </div>
);
