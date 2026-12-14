import React, { useEffect, useMemo, useState } from 'react';
import { Download, BarChart3, Filter } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr } from '@/lib/dados';
import {
  SITUACOES_ACESSO, RESULTADOS, STATUS_RETORNO, TIPOS_IMOVEL, PRIORIDADES, ENCAMINHAMENTOS,
  label, fmtDataHora, fmtData, baixarCSV, diaLocal,
} from '@/lib/ace';
import { inputCls, selectCls, btnPrimary, btnSecondary } from '@/lib/ui';
import PageHeader from '@/components/ace/PageHeader';
import EmptyState from '@/components/ace/EmptyState';

const ABAS = [
  { id: 'visitas', label: 'Visitas' },
  { id: 'imoveis', label: 'Imóveis' },
  { id: 'retornos', label: 'Retornos' },
];

export default function Relatorios() {
  const [aba, setAba] = useState('visitas');
  const [imoveis, setImoveis] = useState([]);
  const [visitas, setVisitas] = useState([]);
  const [retornos, setRetornos] = useState([]);
  const [ciclos, setCiclos] = useState([]);
  const [cicloId, setCicloId] = useState('');
  const [de, setDe] = useState('');
  const [ate, setAte] = useState('');
  const [bairro, setBairro] = useState('');
  const [situacao, setSituacao] = useState('');
  const [encaminhamento, setEncaminhamento] = useState('');
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    (async () => {
      const [i, v, r, c] = await Promise.all([
        base44.entities.Imovel.filter({}, { sort: 'codigo', limit: 500 }),
        base44.entities.Visita.filter({}, { sort: '-data_hora_inicio', limit: 1000 }),
        base44.entities.Retorno.filter({}, { sort: '-created_date', limit: 500 }),
        base44.entities.Ciclo.list('-created_date', 50),
      ]);
      setImoveis(arr(i));
      setVisitas(arr(v));
      setRetornos(arr(r));
      setCiclos(arr(c));
      setCarregando(false);
    })();
  }, []);

  const mapa = useMemo(() => {
    const m = {};
    imoveis.forEach((i) => { m[i.id] = i; });
    return m;
  }, [imoveis]);

  const bairros = useMemo(
    () => [...new Set(imoveis.map((i) => i.bairro).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [imoveis],
  );

  const periodo = (valor) => {
    const dia = diaLocal(valor) || String(valor || '').slice(0, 10);
    if (de && dia < de) return false;
    if (ate && dia > ate) return false;
    return true;
  };

  const visitasFiltradas = visitas.filter((v) => {
    if (cicloId && v.ciclo_id !== cicloId) return false;
    if (!periodo(v.data_hora_inicio)) return false;
    const im = mapa[v.imovel_id];
    if (bairro && im?.bairro !== bairro) return false;
    if (situacao === 'efetiva' && !v.inspecao_efetiva) return false;
    if (situacao === 'sem_inspecao' && (v.inspecao_efetiva || v.status === 'rascunho')) return false;
    if (situacao === 'rascunho' && v.status !== 'rascunho') return false;
    if (encaminhamento && v.encaminhamento !== encaminhamento) return false;
    return true;
  });

  const imoveisFiltrados = imoveis.filter((i) => {
    if (bairro && i.bairro !== bairro) return false;
    return true;
  });

  const retornosFiltrados = retornos.filter((r) => {
    if (!periodo(r.created_date)) return false;
    if (bairro && mapa[r.imovel_id]?.bairro !== bairro) return false;
    if (situacao && situacao !== 'rascunho' && situacao !== 'efetiva' && situacao !== 'sem_inspecao' && r.status !== situacao) return false;
    return true;
  });

  const exportar = () => {
    if (aba === 'visitas') {
      baixarCSV(
        `visitas_${Date.now()}.csv`,
        [
          { label: 'Código', valor: (v) => mapa[v.imovel_id]?.codigo || v.imovel_codigo || '' },
          { label: 'Data e hora', valor: (v) => fmtDataHora(v.data_hora_inicio) },
          { label: 'Situação de acesso', valor: (v) => label(SITUACOES_ACESSO, v.situacao_acesso) },
          { label: 'Resultado', valor: (v) => label(RESULTADOS, v.resultado) },
          { label: 'Encaminhamento', valor: (v) => (v.encaminhamento ? label(ENCAMINHAMENTOS, v.encaminhamento) : '') },
          { label: 'Complemento do encaminhamento', key: 'encaminhamento_detalhe' },
          { label: 'Inspeção efetiva', valor: (v) => (v.inspecao_efetiva ? 'sim' : 'não') },
          { label: 'Retorno necessário', valor: (v) => (v.retorno_necessario ? 'sim' : 'não') },
          { label: 'Status', valor: (v) => v.status },
          { label: 'Bairro', valor: (v) => mapa[v.imovel_id]?.bairro || '' },
          { label: 'Observações', key: 'observacoes' },
        ],
        visitasFiltradas,
      );
    } else if (aba === 'imoveis') {
      baixarCSV(
        `imoveis_${Date.now()}.csv`,
        [
          { label: 'Código', key: 'codigo' },
          { label: 'Tipo', valor: (i) => label(TIPOS_IMOVEL, i.tipo) },
          { label: 'Logradouro', key: 'logradouro' },
          { label: 'Número', key: 'numero' },
          { label: 'Complemento', key: 'complemento' },
          { label: 'Bairro', key: 'bairro' },
          { label: 'Quadra', key: 'quadra' },
          { label: 'Lote', key: 'lote' },
          { label: 'Município', key: 'municipio' },
          { label: 'UF', key: 'uf' },
          { label: 'Ativo', valor: (i) => (i.ativo ? 'sim' : 'não') },
        ],
        imoveisFiltrados,
      );
    } else {
      baixarCSV(
        `retornos_${Date.now()}.csv`,
        [
          { label: 'Código', valor: (r) => mapa[r.imovel_id]?.codigo || r.imovel_codigo || '' },
          { label: 'Motivo', key: 'motivo' },
          { label: 'Prioridade', valor: (r) => label(PRIORIDADES, r.prioridade) },
          { label: 'Data prevista', valor: (r) => (r.data_prevista ? fmtData(r.data_prevista) : '') },
          { label: 'Status', valor: (r) => label(STATUS_RETORNO, r.status) },
          { label: 'Justificativa', key: 'justificativa' },
        ],
        retornosFiltrados,
      );
    }
  };

  const total = aba === 'visitas' ? visitasFiltradas.length : aba === 'imoveis' ? imoveisFiltrados.length : retornosFiltrados.length;

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        eyebrow="Análise"
        title="Relatórios"
        description="Filtre os registros e exporte em CSV para planilha."
        action={
          <button onClick={exportar} disabled={total === 0} className={btnPrimary}>
            <Download className="h-4 w-4" /> Exportar CSV
          </button>
        }
      />

      <div className="flex gap-1 rounded-xl bg-secondary p-1">
        {ABAS.map((a) => (
          <button
            key={a.id}
            onClick={() => setAba(a.id)}
            className={`flex-1 rounded-lg px-3 py-2 text-[12.5px] font-semibold transition-colors ${
              aba === a.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="surface grid gap-2 p-3 sm:grid-cols-2 md:grid-cols-4">
        <select value={cicloId} onChange={(e) => setCicloId(e.target.value)} className={selectCls}>
          <option value="">Ciclo: todos</option>
          {ciclos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <input type="date" value={de} onChange={(e) => setDe(e.target.value)} className={inputCls} />
        <input type="date" value={ate} onChange={(e) => setAte(e.target.value)} className={inputCls} />
        <select value={bairro} onChange={(e) => setBairro(e.target.value)} className={selectCls}>
          <option value="">Bairro: todos</option>
          {bairros.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        {aba === 'visitas' && (
          <select value={situacao} onChange={(e) => setSituacao(e.target.value)} className={`${selectCls} sm:col-span-2`}>
            <option value="">Situação: todas</option>
            <option value="efetiva">Com inspeção efetiva</option>
            <option value="sem_inspecao">Sem inspeção efetiva</option>
            <option value="rascunho">Somente rascunhos</option>
          </select>
        )}
        {aba === 'visitas' && (
          <select value={encaminhamento} onChange={(e) => setEncaminhamento(e.target.value)} className={`${selectCls} sm:col-span-2`}>
            <option value="">Encaminhamento: todos</option>
            {ENCAMINHAMENTOS.map((en) => <option key={en.value} value={en.value}>{en.label}</option>)}
          </select>
        )}
        {aba === 'retornos' && (
          <select value={situacao} onChange={(e) => setSituacao(e.target.value)} className={`${selectCls} sm:col-span-2`}>
            <option value="">Status: todos</option>
            {STATUS_RETORNO.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        )}
      </div>

      {carregando ? (
        <div className="h-40 animate-pulse rounded-2xl bg-secondary" />
      ) : total === 0 ? (
        <EmptyState icon={Filter} title="Nenhum registro no filtro" description="Ajuste o período, o ciclo ou o bairro." />
      ) : (
        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
            <h2 className="flex items-center gap-1.5 text-[13px] font-bold">
              <BarChart3 className="h-4 w-4 text-muted-foreground" /> {total} registro(s)
            </h2>
            <button onClick={exportar} className={btnSecondary}>Exportar</button>
          </div>
          <div className="overflow-x-auto">
            {aba === 'visitas' && (
              <table className="w-full min-w-[640px] text-left">
                <thead className="bg-secondary/50 text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Imóvel</th>
                    <th className="px-4 py-2 font-semibold">Data</th>
                    <th className="px-4 py-2 font-semibold">Acesso</th>
                    <th className="px-4 py-2 font-semibold">Resultado</th>
                    <th className="px-4 py-2 font-semibold">Encaminhamento</th>
                    <th className="px-4 py-2 font-semibold">Inspeção</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {visitasFiltradas.slice(0, 200).map((v) => (
                    <tr key={v.id} className="text-[12.5px]">
                      <td className="px-4 py-2 font-semibold">{mapa[v.imovel_id]?.codigo || v.imovel_codigo}</td>
                      <td className="px-4 py-2 text-muted-foreground">{fmtDataHora(v.data_hora_inicio)}</td>
                      <td className="px-4 py-2">{label(SITUACOES_ACESSO, v.situacao_acesso)}</td>
                      <td className="px-4 py-2">{label(RESULTADOS, v.resultado)}</td>
                      <td className="px-4 py-2">{v.encaminhamento ? label(ENCAMINHAMENTOS, v.encaminhamento) : '—'}</td>
                      <td className="px-4 py-2">{v.inspecao_efetiva ? 'efetiva' : v.status === 'rascunho' ? 'rascunho' : 'não'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {aba === 'imoveis' && (
              <table className="w-full min-w-[640px] text-left">
                <thead className="bg-secondary/50 text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Código</th>
                    <th className="px-4 py-2 font-semibold">Endereço</th>
                    <th className="px-4 py-2 font-semibold">Bairro</th>
                    <th className="px-4 py-2 font-semibold">Tipo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {imoveisFiltrados.slice(0, 200).map((i) => (
                    <tr key={i.id} className="text-[12.5px]">
                      <td className="px-4 py-2 font-semibold">{i.codigo}</td>
                      <td className="px-4 py-2">{i.logradouro || i.identificacao_alternativa} {i.numero || ''}</td>
                      <td className="px-4 py-2 text-muted-foreground">{i.bairro || '—'}</td>
                      <td className="px-4 py-2">{label(TIPOS_IMOVEL, i.tipo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {aba === 'retornos' && (
              <table className="w-full min-w-[640px] text-left">
                <thead className="bg-secondary/50 text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Imóvel</th>
                    <th className="px-4 py-2 font-semibold">Motivo</th>
                    <th className="px-4 py-2 font-semibold">Previsto</th>
                    <th className="px-4 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {retornosFiltrados.slice(0, 200).map((r) => (
                    <tr key={r.id} className="text-[12.5px]">
                      <td className="px-4 py-2 font-semibold">{mapa[r.imovel_id]?.codigo || r.imovel_codigo}</td>
                      <td className="px-4 py-2">{r.motivo}</td>
                      <td className="px-4 py-2 text-muted-foreground">{r.data_prevista ? fmtData(r.data_prevista) : '—'}</td>
                      <td className="px-4 py-2">{label(STATUS_RETORNO, r.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">
        A tela mostra até 200 linhas; a exportação inclui todos os registros filtrados.
      </p>
    </div>
  );
}
