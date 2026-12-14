import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import { CATEGORIAS_DEPOSITO } from '@/lib/categoriasDeposito';

export default function GuiaCategoriasDeposito({ abertoInicial = true }) {
  const [aberto, setAberto] = useState(abertoInicial);

  return (
    <div className="rounded-xl border border-border bg-secondary/40">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
      >
        <span className="flex items-center gap-1.5 text-[12px] font-bold">
          <Info className="h-3.5 w-3.5 text-muted-foreground" /> Tipos de depósito e exemplos
        </span>
        {aberto ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>

      {aberto && (
        <ul className="space-y-1.5 border-t border-border/60 px-3.5 py-3">
          {CATEGORIAS_DEPOSITO.map((c) => (
            <li key={c.codigo} className="flex gap-2 text-[12px] leading-snug">
              <span className="mt-px inline-flex h-5 min-w-[30px] shrink-0 items-center justify-center rounded-md bg-primary/10 px-1 text-[11px] font-bold text-primary">
                {c.codigo}
              </span>
              <span className="min-w-0">
                <span className="font-semibold">{c.classificacao}</span>
                <span className="text-muted-foreground"> · {c.exemplos}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
