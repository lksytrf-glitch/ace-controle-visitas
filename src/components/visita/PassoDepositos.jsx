import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CONDICOES, RESULTADOS } from '@/lib/ace';
import { inputCls, selectCls, btnSecondary, btnGhost } from '@/lib/ui';
import { exemploCategoria } from '@/lib/categoriasDeposito';
import Field from '@/components/ace/Field';
import Fotos from '@/components/ace/Fotos';
import GuiaCategoriasDeposito from '@/components/deposito/GuiaCategoriasDeposito';

export const depositoVazio = {
  categoria: '',
  descricao: '',
  qtd_inspecionada: '',
  qtd_com_agua: '',
  qtd_suspeita: '',
  condicao: 'bom',
  providencia: '',
  fotos: [],
};

export default function PassoDepositos({ visita, set, depositos, setDepositos, categorias }) {
  const atualizar = (idx, campo, valor) =>
    setDepositos((ds) => ds.map((d, i) => (i === idx ? { ...d, [campo]: valor } : d)));

  const escolherCategoria = (idx, codigo) => {
    const cat = (categorias || []).find((c) => c.codigo === codigo);
    setDepositos((ds) =>
      ds.map((d, i) => (i === idx ? { ...d, categoria: codigo, descricao: d.descricao || cat?.descricao || '' } : d)),
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Resultado da inspeção">
          <select value={visita.resultado || 'nao_avaliado'} onChange={(e) => set('resultado', e.target.value)} className={selectCls}>
            {RESULTADOS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </Field>
        {visita.situacao_acesso === 'acesso_parcial' && (
          <Field label="Áreas não acessadas">
            <input
              value={visita.areas_nao_acessadas || ''}
              onChange={(e) => set('areas_nao_acessadas', e.target.value)}
              className={inputCls}
              placeholder="Ex.: quintal dos fundos, caixa d'água"
            />
          </Field>
        )}
      </div>

      <GuiaCategoriasDeposito />

      <div className="space-y-3">
        {depositos.length === 0 && (
          <div className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-[12.5px] text-muted-foreground">
            Nenhum depósito registrado. Adicione os depósitos inspecionados.
          </div>
        )}

        {depositos.map((d, idx) => (
          <div key={idx} className="rounded-xl border border-border p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-bold">Depósito {idx + 1}</p>
              <button onClick={() => setDepositos((ds) => ds.filter((_, i) => i !== idx))} className={btnGhost} type="button">
                <Trash2 className="h-3.5 w-3.5" /> remover
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Field label="Categoria" className="col-span-1">
                <select value={d.categoria} onChange={(e) => escolherCategoria(idx, e.target.value)} className={selectCls}>
                  <option value="">—</option>
                  {(categorias || []).map((c) => (
                    <option key={c.codigo} value={c.codigo}>
                      {c.descricao ? `${c.codigo} — ${c.descricao}` : c.codigo}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Descrição" className="col-span-1 sm:col-span-3">
                <input value={d.descricao} onChange={(e) => atualizar(idx, 'descricao', e.target.value)} className={inputCls} />
              </Field>
              <Field label="Inspecionados">
                <input type="number" min="0" step="1" value={d.qtd_inspecionada} onChange={(e) => atualizar(idx, 'qtd_inspecionada', e.target.value)} className={inputCls} />
              </Field>
              <Field label="Com água">
                <input type="number" min="0" step="1" value={d.qtd_com_agua} onChange={(e) => atualizar(idx, 'qtd_com_agua', e.target.value)} className={inputCls} />
              </Field>
              <Field label="Suspeitos">
                <input type="number" min="0" step="1" value={d.qtd_suspeita} onChange={(e) => atualizar(idx, 'qtd_suspeita', e.target.value)} className={inputCls} />
              </Field>
              <Field label="Condição">
                <select value={d.condicao} onChange={(e) => atualizar(idx, 'condicao', e.target.value)} className={selectCls}>
                  {CONDICOES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Providência" className="col-span-2 sm:col-span-4">
                <input value={d.providencia} onChange={(e) => atualizar(idx, 'providencia', e.target.value)} className={inputCls} placeholder="Ex.: eliminado, vedado, orientado" />
              </Field>
            </div>
            <div className="mt-2.5 border-t border-border/60 pt-2.5">
              <p className="field-label mb-1.5">
                Fotos do foco {Number(d.qtd_suspeita) > 0 ? '' : '(opcional)'}
              </p>
              <Fotos
                fotos={d.fotos}
                onChange={(v) => atualizar(idx, 'fotos', v)}
                max={4}
                compacto
                rotuloBotao="Fotografar foco"
              />
              {Number(d.qtd_suspeita) > 0 && !(d.fotos?.length) && (
                <p className="mt-1 text-[11.5px] text-amber-700">Recomendado: registre a foto do depósito com suspeita.</p>
              )}
            </div>
            {exemploCategoria(d.categoria) && (
              <p className="mt-2.5 border-t border-border/60 pt-2 text-[11.5px] leading-snug text-muted-foreground">
                <span className="font-semibold text-foreground">{exemploCategoria(d.categoria).classificacao}:</span>{' '}
                exemplos — {exemploCategoria(d.categoria).exemplos}
              </p>
            )}
          </div>
        ))}

        <button type="button" onClick={() => setDepositos((ds) => [...ds, { ...depositoVazio }])} className={btnSecondary}>
          <Plus className="h-4 w-4" /> Adicionar depósito
        </button>
      </div>
      <p className="text-[11.5px] leading-relaxed text-muted-foreground">
        As categorias são parametrizáveis em Configurações. Valide as definições com a vigilância municipal.
      </p>
    </div>
  );
}
