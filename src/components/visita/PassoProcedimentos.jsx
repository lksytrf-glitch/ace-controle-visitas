import React from 'react';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { TIPOS_PROCEDIMENTO } from '@/lib/ace';
import { inputCls, selectCls, btnSecondary, btnGhost } from '@/lib/ui';
import Field from '@/components/ace/Field';

export const procedimentoVazio = {
  tipo: 'orientacao',
  assunto: '',
  tipo_eliminacao: '',
  qtd_eliminacao: '',
  produto: '',
  formulacao: '',
  dose: '',
  unidade: '',
  lote: '',
  local_aplicacao: '',
  metodo: '',
  amostra_identificacao: '',
  amostra_origem: '',
  amostra_destino: '',
  amostra_situacao: '',
  descricao: '',
};

export default function PassoProcedimentos({ procedimentos, setProcedimentos }) {
  const atualizar = (idx, campo, valor) =>
    setProcedimentos((ps) => ps.map((p, i) => (i === idx ? { ...p, [campo]: valor } : p)));

  return (
    <div className="space-y-3">
      {procedimentos.length === 0 && (
        <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-[12.5px] text-muted-foreground">
          Nenhum procedimento registrado.
        </div>
      )}

      {procedimentos.map((p, idx) => (
        <div key={idx} className="rounded-xl border border-border p-3.5">
          <div className="flex items-center justify-between gap-2">
            <select value={p.tipo} onChange={(e) => atualizar(idx, 'tipo', e.target.value)} className={`${selectCls} max-w-[240px]`}>
              {TIPOS_PROCEDIMENTO.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <button onClick={() => setProcedimentos((ps) => ps.filter((_, i) => i !== idx))} className={btnGhost} type="button">
              <Trash2 className="h-3.5 w-3.5" /> remover
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {p.tipo === 'orientacao' && (
              <Field label="Assunto" className="col-span-2 sm:col-span-4">
                <input value={p.assunto} onChange={(e) => atualizar(idx, 'assunto', e.target.value)} className={inputCls} placeholder="Ex.: armazenamento correto de água" />
              </Field>
            )}

            {p.tipo === 'eliminacao' && (
              <>
                <Field label="Tipo de depósito" className="col-span-2">
                  <input value={p.tipo_eliminacao} onChange={(e) => atualizar(idx, 'tipo_eliminacao', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Quantidade">
                  <input type="number" min="0" step="1" value={p.qtd_eliminacao} onChange={(e) => atualizar(idx, 'qtd_eliminacao', e.target.value)} className={inputCls} />
                </Field>
              </>
            )}

            {p.tipo === 'tratamento' && (
              <>
                <Field label="Produto" className="col-span-2">
                  <input value={p.produto} onChange={(e) => atualizar(idx, 'produto', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Formulação">
                  <input value={p.formulacao} onChange={(e) => atualizar(idx, 'formulacao', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Lote">
                  <input value={p.lote} onChange={(e) => atualizar(idx, 'lote', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Dose">
                  <input value={p.dose} onChange={(e) => atualizar(idx, 'dose', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Unidade">
                  <input value={p.unidade} onChange={(e) => atualizar(idx, 'unidade', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Local de aplicação" className="col-span-2">
                  <input value={p.local_aplicacao} onChange={(e) => atualizar(idx, 'local_aplicacao', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Método" className="col-span-2">
                  <input value={p.metodo} onChange={(e) => atualizar(idx, 'metodo', e.target.value)} className={inputCls} />
                </Field>
              </>
            )}

            {p.tipo === 'coleta' && (
              <>
                <Field label="Identificação da amostra" className="col-span-2" hint="Obrigatória">
                  <input value={p.amostra_identificacao} onChange={(e) => atualizar(idx, 'amostra_identificacao', e.target.value)} className={inputCls} placeholder="Ex.: AM-2026-0142" />
                </Field>
                <Field label="Origem">
                  <input value={p.amostra_origem} onChange={(e) => atualizar(idx, 'amostra_origem', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Destino">
                  <input value={p.amostra_destino} onChange={(e) => atualizar(idx, 'amostra_destino', e.target.value)} className={inputCls} />
                </Field>
                <Field label="Situação" className="col-span-2" hint="Ex.: encaminhada ao laboratório">
                  <input value={p.amostra_situacao} onChange={(e) => atualizar(idx, 'amostra_situacao', e.target.value)} className={inputCls} />
                </Field>
              </>
            )}

            {['inspecao', 'vedacao', 'encaminhamento', 'outro'].includes(p.tipo) && (
              <Field label="Descrição" className="col-span-2 sm:col-span-4">
                <input value={p.descricao} onChange={(e) => atualizar(idx, 'descricao', e.target.value)} className={inputCls} />
              </Field>
            )}
          </div>
        </div>
      ))}

      <button type="button" onClick={() => setProcedimentos((ps) => [...ps, { ...procedimentoVazio }])} className={btnSecondary}>
        <Plus className="h-4 w-4" /> Adicionar procedimento
      </button>

      <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        O app não sugere doses. Registre apenas o que foi executado, conforme o protocolo municipal.
      </p>
    </div>
  );
}
