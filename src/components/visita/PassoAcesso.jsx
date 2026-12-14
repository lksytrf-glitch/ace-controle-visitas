import React from 'react';
import { SITUACOES_ACESSO, paraInputLocal, deInputLocal } from '@/lib/ace';
import { inputCls } from '@/lib/ui';
import Field from '@/components/ace/Field';

export default function PassoAcesso({ visita, set, dataAlterada }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="field-label mb-2">Situação de acesso</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SITUACOES_ACESSO.map((s) => {
            const ativo = visita.situacao_acesso === s.value;
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => set('situacao_acesso', s.value)}
                className={`rounded-xl border px-3.5 py-3 text-left transition-colors ${
                  ativo ? 'border-primary bg-primary/[0.06]' : 'border-border hover:bg-secondary/60'
                }`}
              >
                <span className={`block text-[13px] font-semibold ${ativo ? 'text-primary' : ''}`}>{s.label}</span>
                <span className="mt-0.5 block text-[10.5px] text-muted-foreground">
                  {s.inspeciona ? 'permite registrar inspeção' : 'não conta como imóvel inspecionado'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Data e hora inicial" hint="Preenchida automaticamente; altere apenas se necessário">
          <input
            type="datetime-local"
            value={paraInputLocal(visita.data_hora_inicio)}
            onChange={(e) => set('data_hora_inicio', deInputLocal(e.target.value))}
            className={inputCls}
          />
        </Field>
        {dataAlterada && (
          <Field label="Justificativa da alteração" hint="Obrigatória ao mudar a data/hora">
            <input
              value={visita.justificativa_data || ''}
              onChange={(e) => set('justificativa_data', e.target.value)}
              className={inputCls}
              placeholder="Motivo do ajuste"
            />
          </Field>
        )}
      </div>
    </div>
  );
}
