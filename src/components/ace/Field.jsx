import React from 'react';

export default function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="field-label mb-1.5 block">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1 block text-[11.5px] font-medium text-destructive">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-[11.5px] text-muted-foreground">{hint}</span>
      )}
    </label>
  );
}
