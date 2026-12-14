import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, History, ClipboardPlus, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr } from '@/lib/dados';
import {
  SITUACOES_ACESSO, RESULTADOS, QUEM_RECEBEU, TIPOS_PROCEDIMENTO,
  label, fmtDataHora, fmtData,
} from '@/lib/ace';
import { btnGhost, btnPrimary, btnSecondary } from '@/lib/ui';
import { resultadoTone } from '@/lib/tons';
import Badge from '@/components/ace/Badge';
import EmptyState from '@/components/ace/EmptyState';
import Fotos from '@/components/ace/Fotos';

function Dado({ rotulo, valor }) {
  if (!valor) return null;
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{rotulo}</p>
      <p className="mt-0.5 text-[12.5px]">{valor}</p>
    </div>
  );
}

function DetalheVisita({ v }) {
  const [dados, setDados] = useState(null);

  useEffect(() => {
    let ativo = true;
    (async () => {
      const [d, p] = await Promise.all([
        base44.entities.DepositoInspecionado.filter({ visita_id: v.id }, { limit: 200 }),
        base44.entities.Procedimento.filter({ visita_id: v.id }, { limit: 200 }),
      ]);
      if (ativo) setDados({ depositos: arr(d), procedimentos: arr(p) });
    })();
    return () => { ativo = false; };
  }, [v.id]);

  if (!dados) {
    return (
      <div className="flex items-center gap-2 px-4 pb-3 text-[12px] text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> carregando detalhes...
      </div>
    );
  }

  return (
    <div className="space-y-3 border-t border-border/60 bg-secondary/40 px-4 py-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Dado rotulo="Acesso" valor={label(SITUACOES_ACESSO, v.situacao_acesso)} />
        <Dado rotulo="Quem recebeu" valor={label(QUEM_RECEBEU, v.quem_recebeu)} />
        <Dado rotulo="Contato" valor={v.nome_contato} />
        <Dado rotulo="Resultado" valor={label(RESULTADOS, v.resultado)} />
        <Dado rotulo="Início" valor={fmtDataHora(v.data_hora_inicio)} />
        <Dado rotulo="Fim" valor={v.data_hora_fim ? fmtDataHora(v.data_hora_fim) : ''} />
        <Dado rotulo="Retorno" valor={v.retorno_necessario ? `${v.motivo_retorno || 'necessário'}${v.data_retorno ? ` — previsto ${fmtData(v.data_retorno)}` : ''}` : ''} />
        <Dado rotulo="Áreas não acessadas" valor={v.areas_nao_acessadas} />
      </div>

      {v.observacoes_atendimento && (
        <p className="text-[12.5px] leading-relaxed">
          <span className="font-semibold">Atendimento: </span>{v.observacoes_atendimento}
        </p>
      )}
      {v.observacoes && (
        <p className="text-[12.5px] leading-relaxed">
          <span className="font-semibold">Observações: </span>{v.observacoes}
        </p>
      )}

      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Depósitos inspecionados ({dados.depositos.length})
        </p>
        {dados.depositos.length === 0 ? (
          <p className="mt-1 text-[12px] text-muted-foreground">{v.inspecao_efetiva ? 'Nenhum depósito registrado.' : 'Inspeção não efetiva nesta visita.'}</p>
        ) : (
          <ul className="mt-1 space-y-1">
            {dados.depositos.map((d) => (
              <li key={d.id} className="text-[12px]">
                <span className="font-semibold">{d.categoria}</span>
                {d.descricao ? ` — ${d.descricao}` : ''} · inspecionados {d.qtd_inspecionada ?? 0}
                {d.qtd_com_agua ? ` · com água ${d.qtd_com_agua}` : ''}
                {d.qtd_suspeita ? ` · suspeitos ${d.qtd_suspeita}` : ''}
                {d.providencia ? ` · ${d.providencia}` : ''}
                {d.fotos?.length > 0 && <div className="mt-1"><Fotos fotos={d.fotos} somenteLeitura compacto /></div>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Procedimentos ({dados.procedimentos.length})
        </p>
        {dados.procedimentos.length === 0 ? (
          <p className="mt-1 text-[12px] text-muted-foreground">Nenhum procedimento registrado.</p>
        ) : (
          <ul className="mt-1 space-y-1">
            {dados.procedimentos.map((p) => (
              <li key={p.id} className="text-[12px]">
                <span className="font-semibold">{label(TIPOS_PROCEDIMENTO, p.tipo)}</span>
                {p.assunto || p.descricao ? ` — ${p.assunto || p.descricao}` : ''}
                {p.tipo_eliminacao ? ` · ${p.tipo_eliminacao} (${p.qtd_eliminacao ?? 0})` : ''}
                {p.produto ? ` · ${p.produto} ${p.dose || ''} ${p.unidade || ''}`.trimEnd() : ''}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link to={`/visitas/${v.id}`} className={btnSecondary}>
        <ClipboardPlus className="h-3.5 w-3.5" /> Abrir visita
      </Link>
    </div>
  );
}

export default function HistoricoVisitas({ imovelId, visitas }) {
  const [aberta, setAberta] = useState(null);
  const [limite, setLimite] = useState(8);

  return (
    <div className="surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
        <h2 className="flex items-center gap-1.5 text-[13px] font-bold">
          <History className="h-4 w-4 text-muted-foreground" /> Histórico de visitas
          <span className="ml-1 text-[11.5px] font-medium text-muted-foreground">({visitas.length})</span>
        </h2>
        <Link to={`/historico?imovel=${imovelId}`} className={btnGhost}>ver completo</Link>
      </div>

      {visitas.length === 0 ? (
        <EmptyState
          icon={ClipboardPlus}
          title="Nenhuma visita registrada"
          description="Inicie uma nova visita para registrar o acesso e a inspeção deste imóvel."
          action={<Link to={`/visitas/nova?imovel=${imovelId}`} className={btnPrimary}><ClipboardPlus className="h-4 w-4" /> Nova visita</Link>}
        />
      ) : (
        <>
          <ul className="divide-y divide-border/60">
            {visitas.slice(0, limite).map((v) => {
              const expandida = aberta === v.id;
              return (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => setAberta(expandida ? null : v.id)}
                    className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-secondary/50"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold">
                        {fmtDataHora(v.data_hora_inicio)} · {label(SITUACOES_ACESSO, v.situacao_acesso)}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                        {v.status === 'rascunho'
                          ? 'Rascunho não finalizado'
                          : `Inspeção ${v.inspecao_efetiva ? 'efetiva' : 'não efetiva'} · ${label(RESULTADOS, v.resultado)}`}
                        {v.status === 'corrigida' ? ' · corrigida' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {v.status === 'rascunho' && <Badge tone="yellow">rascunho</Badge>}
                      {v.status === 'corrigida' && <Badge tone="blue">corrigida</Badge>}
                      {v.status === 'finalizada' && <Badge tone={resultadoTone[v.resultado]}>finalizada</Badge>}
                      {expandida ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                    </div>
                  </button>
                  {expandida && <DetalheVisita v={v} />}
                </li>
              );
            })}
          </ul>
          {visitas.length > limite && (
            <div className="border-t border-border/60 px-4 py-3">
              <button onClick={() => setLimite((l) => l + 8)} className={btnGhost}>
                mostrar mais ({visitas.length - limite})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
