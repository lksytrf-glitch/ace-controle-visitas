import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { History, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import {
  SITUACOES_ACESSO, RESULTADOS, PRIORIDADES, label, fmtDataHora, fmtData, retornoAtrasado,
} from '@/lib/ace';
import { btnGhost } from '@/lib/ui';
import { resultadoTone } from '@/lib/tons';
import Badge from '@/components/ace/Badge';

export default function ResumoHistorico({ imovelId, visitas = [], retornos = [] }) {
  const [aberto, setAberto] = useState(true);

  if (visitas.length === 0 && retornos.length === 0) return null;

  const ultimas = visitas.slice(0, 4);

  return (
    <div className="surface overflow-hidden">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-secondary/50"
      >
        <h2 className="flex items-center gap-1.5 text-[12.5px] font-bold">
          <History className="h-4 w-4 text-muted-foreground" /> Histórico deste imóvel
          <span className="ml-0.5 text-[11px] font-medium text-muted-foreground">
            ({visitas.length} visita{visitas.length === 1 ? '' : 's'} anterior{visitas.length === 1 ? '' : 'es'})
          </span>
        </h2>
        {aberto ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </button>

      {aberto && (
        <div className="space-y-3 border-t border-border/60 px-4 py-3">
          {retornos.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5" /> {retornos.length} retorno(s) pendente(s) deste imóvel
              </p>
              <ul className="mt-1 space-y-1">
                {retornos.map((r) => (
                  <li key={r.id} className="text-[11.5px] text-amber-900">
                    {r.motivo} · {r.data_prevista ? fmtData(r.data_prevista) : 'sem data'} · prioridade{' '}
                    {label(PRIORIDADES, r.prioridade).toLowerCase()}
                    {retornoAtrasado(r) ? ' · atrasado' : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {ultimas.length > 0 ? (
            <ul className="space-y-1.5">
              {ultimas.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <span>
                    <span className="font-semibold">{fmtDataHora(v.data_hora_inicio)}</span>
                    {' · '}{label(SITUACOES_ACESSO, v.situacao_acesso)}
                    {v.status !== 'rascunho' && ` · ${label(RESULTADOS, v.resultado)}`}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {v.status === 'rascunho' && <Badge tone="yellow">rascunho</Badge>}
                    {v.status === 'corrigida' && <Badge tone="blue">corrigida</Badge>}
                    {v.status === 'finalizada' && <Badge tone={resultadoTone[v.resultado]}>finalizada</Badge>}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-muted-foreground">Nenhuma visita anterior registrada.</p>
          )}

          <Link to={`/imoveis/${imovelId}`} className={btnGhost}>
            Ver histórico completo
          </Link>
        </div>
      )}
    </div>
  );
}
