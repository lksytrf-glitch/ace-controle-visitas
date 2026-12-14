import React from 'react';

const TONES = {
  default: { accent: '', value: '', icon: 'text-primary/50' },
  neutral: { accent: '', value: '', icon: 'text-primary/50' },
  success: { accent: 'border-emerald-200/70 bg-emerald-50/50', value: '', icon: 'text-emerald-600/70' },
  warning: { accent: 'border-amber-200/70 bg-amber-50/50', value: '', icon: 'text-amber-600/70' },
  primary: { accent: 'border-primary/20 bg-primary/[0.04]', value: '', icon: 'text-primary/50' },
  danger: {
    accent: 'border-destructive/25 bg-destructive/5',
    value: 'text-destructive',
    icon: 'text-destructive/60',
  },
};

export default function Stat({ label, value, hint, icon: Icon, tone = 'default', onClick }) {
  const t = TONES[tone] || TONES.default;
  const { accent, value: valueTone, icon: iconTone } = t;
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
