import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { History as HistoryIcon, Filter } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr } from '@/lib/dados';
import {
  SITUACOES_ACESSO, RESULTADOS, STATUS_RETORNO, ENCAMINHAMENTOS, label, fmtDataHora, retornoAtrasado,
} from '@/lib/ace';
import { inputCls, selectCls, btnGhost } from '@/lib/ui';
import { statusRetornoTone } from '@/lib/tons';
import PageHeader from '@/components/ace/PageHeader';
import Badge from '@/components/ace/Badge';
import EmptyState from '@/components/ace/EmptyState';

export default function Historico() {
  const [params, setParams] = useSearchParams();
  const imovelFiltro = params.get('imovel') || '';
  const [imoveis, setImoveis] = useState([]);
  const [visitas, setVisitas] = useState([]);
  const [retornos, setRetornos] = useState([]);
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [encaminhamento, setEncaminhamento] = useState('');
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    (async () => {
      setCarregando(true);
      const [i, v, r] = await Promise.all([
        base44.entities.Imovel.filter({}, { sort: 'codigo', limit: 500 }),
        base44.entities.Visita.filter(imovelFiltro ? { imovel_id: imovelFiltro } : {}, { sort: '-data_hora_inicio', limit: 400 }),
        base44.entities.Retorno.filter(imovelFiltro ? { imovel_id: imovelFiltro } : {}, { sort: '-created_date', limit: 200 }),
      ]);
      setImoveis(arr(i));
      setVisitas(arr(v));
      setRetornos(arr(r));
      setCarregando(false);
    })();
  }, [imovelFiltro]);

  const mapaImoveis = useMemo(() => {
    const m = {};
    imoveis.forEach((i) => { m[i.id] = i; });
    return m;
  }, [imoveis]);

  const noPeriodo = (valor) => {
    const dia = String(valor || '').slice(0, 10);
    if (de && dia < de) return false;
    if (ate && dia > ate) return false;
    return true;
  };

  const visitasFiltradas = visitas.filter(
    (v) => noPeriodo(v.data_hora_inicio) && (!encaminhamento || v.encaminhamento === encaminhamento),
  );
  const retornosFiltrados = retornos.filter((r) => noPeriodo(r.created_date));

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        eyebrow="Registros"
        title="Histórico"
        description="Visitas e retornos em ordem cronológica. Visitas em rascunho aparecem separadas e não entram nos indicadores."
      />

      <div className="surface grid gap-2 p-3 sm:grid-cols-2 md:grid-cols-4">
        <select
          value={imovelFiltro}
          onChange={(e) => {
            const valor = e.target.value;
            if (valor) setParams({ imovel: valor });
            else setParams({});
          }}
          className={selectCls}
        >
          <option value="">Todos os imóveis</option>
          {imoveis.map((i) => (
            <option key={i.id} value={i.id}>{i.codigo} — {i.logradouro || i.identificacao_alternativa}</option>
          ))}
        </select>
        <input type="date" value={de} onChange={(e) => setDe(e.target.value)} className={inputCls} />
        <input type="date" value={ate} onChange={(e) => setAte(e.target.value)} className={inputCls} />
        <select value={encaminhamento} onChange={(e) => setEncaminhamento(e.target.value)} className={selectCls}>
          <option value="">Encaminhamento: todos</option>
          {ENCAMINHAMENTOS.map((en) => (
            <option key={en.value} value={en.value}>{en.label}</option>
          ))}
        </select>
      </div>

      {carregando ? (
        <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-secondary" />)}</div>
      ) : (
        <>
          <div className="surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
              <h2 className="flex items-center gap-1.5 text-[13px] font-bold">
                <HistoryIcon className="h-4 w-4 text-muted-foreground" /> Visitas
              </h2>
              <span className="text-[11.5px] text-muted-foreground">{visitasFiltradas.length}</span>
            </div>
            {visitasFiltradas.length === 0 ? (
              <EmptyState icon={Filter} title="Nenhuma visita no período" description="Ajuste o imóvel ou o intervalo de datas." />
            ) : (
              <ul className="divide-y divide-border/60">
                {visitasFiltradas.map((v) => (
                  <li key={v.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold">
                          {fmtDataHora(v.data_hora_inicio)} · {label(SITUACOES_ACESSO, v.situacao_acesso)}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                          {mapaImoveis[v.imovel_id]?.codigo || v.imovel_codigo} · {label(RESULTADOS, v.resultado)} ·{' '}
                          {v.inspecao_efetiva ? 'inspeção efetiva' : 'sem inspeção efetiva'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {v.encaminhamento && <Badge tone="purple">{label(ENCAMINHAMENTOS, v.encaminhamento)}</Badge>}
                        {v.status === 'rascunho' && <Badge tone="yellow">rascunho</Badge>}
                        {v.status === 'corrigida' && <Badge tone="blue">corrigida</Badge>}
                        {v.status === 'finalizada' && <Badge tone="green">finalizada</Badge>}
                        <Link to={`/visitas/${v.id}`} className={btnGhost}>abrir</Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
              <h2 className="text-[13px] font-bold">Retornos</h2>
              <span className="text-[11.5px] text-muted-foreground">{retornosFiltrados.length}</span>
            </div>
            {retornosFiltrados.length === 0 ? (
              <EmptyState icon={Filter} title="Nenhum retorno no período" />
            ) : (
              <ul className="divide-y divide-border/60">
                {retornosFiltrados.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="text-[13px] font-semibold">{r.motivo}</p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {mapaImoveis[r.imovel_id]?.codigo || r.imovel_codigo} · criado {fmtDataHora(r.created_date)}
                        {r.data_prevista ? ` · previsto ${String(r.data_prevista).slice(0, 10).split('-').reverse().join('/')}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {retornoAtrasado(r) && <Badge tone="red">atrasado</Badge>}
                      <Badge tone={statusRetornoTone[r.status]}>{label(STATUS_RETORNO, r.status)}</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
