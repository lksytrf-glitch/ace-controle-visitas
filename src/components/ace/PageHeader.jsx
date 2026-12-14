import React from 'react';

export default function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <div className="flex items-center gap-2">
            <span className="h-3 w-[3px] rounded-full bg-primary/70" />
            <p className="text-[12.5px] font-semibold text-primary/80">{eyebrow}</p>
          </div>
        )}
        <h1 className="page-title mt-1.5">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
