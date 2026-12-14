import React from 'react';
import { MOTIVOS_RETORNO, PRIORIDADES, fmtData } from '@/lib/ace';
import { inputCls, selectCls } from '@/lib/ui';
import Field from '@/components/ace/Field';

const DIAS_RETORNO = [15, 30, 45, 60, 90, 120];

const somarDias = (dias) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const diasAte = (data) => {
  if (!data) return '';
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const alvo = new Date(`${String(data).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(alvo.getTime())) return '';
  return String(Math.round((alvo - hoje) / 86400000));
};

export default function PassoRetorno({ visita, set }) {
  const diasSelecionados = diasAte(visita.data_retorno);
  const opcoes = DIAS_RETORNO.map(String);
  if (diasSelecionados && !opcoes.includes(diasSelecionados)) opcoes.push(diasSelecionados);

  return (
    <div className="space-y-4">
      <div>
        <p className="field-label mb-2">É necessário retorno?</p>
        <div className="flex gap-2">
          {[
            { v: true, l: 'Sim' },
            { v: false, l: 'Não' },
          ].map((o) => (
            <button
              key={String(o.v)}
              type="button"
              onClick={() => set('retorno_necessario', o.v)}
              className={`flex-1 rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                Boolean(visita.retorno_necessario) === o.v ? 'border-primary bg-primary/[0.06] text-primary' : 'border-border hover:bg-secondary/60'
              }`}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      {visita.retorno_necessario && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Motivo">
              <select value={visita.motivo_retorno || ''} onChange={(e) => set('motivo_retorno', e.target.value)} className={selectCls}>
                <option value="">Selecione</option>
                {MOTIVOS_RETORNO.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Prioridade">
              <select value={visita.prioridade_retorno || 'normal'} onChange={(e) => set('prioridade_retorno', e.target.value)} className={selectCls}>
                {PRIORIDADES.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            label="Retornar em quantos dias?"
            hint={
              visita.data_retorno
                ? `Data prevista: ${fmtData(visita.data_retorno)}`
                : 'Sem prazo, a pendência fica aguardando agendamento'
            }
          >
            <select
              value={diasSelecionados}
              onChange={(e) => set('data_retorno', e.target.value ? somarDias(Number(e.target.value)) : '')}
              className={selectCls}
            >
              <option value="">Sem prazo definido</option>
              {opcoes.map((d) => (
                <option key={d} value={d}>{Number(d) === 1 ? '1 dia' : `${d} dias`}</option>
              ))}
            </select>
          </Field>
          <Field label="Observações do retorno">
            <textarea
              value={visita.observacoes_retorno || ''}
              onChange={(e) => set('observacoes_retorno', e.target.value)}
              rows={3}
              className={inputCls}
            />
          </Field>
        </>
      )}

      <Field label="Observações gerais da visita">
        <textarea value={visita.observacoes || ''} onChange={(e) => set('observacoes', e.target.value)} rows={3} className={inputCls} />
      </Field>
    </div>
  );
}
