import React from 'react';

export default function Stat({ label, value, hint, icon: Icon, tone = 'default', onClick }) {
  const accent =
    tone === 'danger'
      ? 'border-destructive/25 bg-destructive/5 text-destructive'
      : tone === 'primary'
        ? 'border-primary/20 bg-primary/[0.04]'
        : '';
  const valueTone = tone === 'danger' ? 'text-destructive' : '';
  const iconTone = tone === 'danger' ? 'text-destructive/60' : 'text-primary/50';
  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`surface w-full p-4 text-left ${accent} ${
        onClick ? 'transition-colors hover:border-primary/30 hover:bg-secondary/40' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-semibold leading-snug text-muted-foreground">{label}</p>
        {Icon && <Icon className={`h-4 w-4 shrink-0 ${iconTone}`} strokeWidth={1.9} />}
      </div>
      <p className={`mt-2.5 font-heading text-[26px] font-extrabold leading-none ${valueTone}`}>{value}</p>
      {hint && <p className="mt-1.5 text-[10.5px] text-muted-foreground">{hint}</p>}
    </Tag>
  );
}
