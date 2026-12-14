import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="surface flex flex-col items-center px-6 py-12 text-center">
      {Icon && (
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </span>
      )}
      <h3 className="mt-4 text-[15px] font-bold">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
