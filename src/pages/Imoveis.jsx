import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Building2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr } from '@/lib/dados';
import { normalizar, label, TIPOS_IMOVEL } from '@/lib/ace';
import { inputCls, selectCls, btnPrimary, btnGhost } from '@/lib/ui';
import { tipoTone } from '@/lib/tons';
import PageHeader from '@/components/ace/PageHeader';
import Badge from '@/components/ace/Badge';
import EmptyState from '@/components/ace/EmptyState';

const SITUACOES = [
  { value: 'inspecionado', label: 'Inspecionado no ciclo' },
  { value: 'tentativa', label: 'Com tentativa sem inspeção' },
  { value: 'pendente', label: 'Pendente no ciclo' },
];

export default function Imoveis() {
  const [imoveis, setImoveis] = useState([]);
  const [visitas, setVisitas] = useState([]);
  const [ciclos, setCiclos] = useState([]);
  const [cicloId, setCicloId] = useState('');
  const [ciclo, setCiclo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [bairro, setBairro] = useState('');
  const [tipo, setTipo] = useState('');
  const [situacao, setSituacao] = useState('');
  const [arquivados, setArquivados] = useState(false);

  useEffect(() => {
    base44.entities.Ciclo.list('-created_date', 50).then((c) => setCiclos(arr(c)));
  }, []);

  useEffect(() => {
    (async () => {
      setCarregando(true);
      const lista = arr(
        await base44.entities.Imovel.filter(arquivados ? {} : { ativo: true }, { sort: 'codigo', limit: 500 }),
      );
      const escolhido = cicloId
        ? ciclos.find((c) => c.id === cicloId)
        : ciclos.find((c) => c.status === 'ativo');
      const filtro = { status: { $in: ['finalizada', 'corrigida'] } };
      if (escolhido) filtro.ciclo_id = escolhido.id;
      const vs = escolhido ? arr(await base44.entities.Visita.filter(filtro, { limit: 1000 })) : [];
      setCiclo(escolhido || null);
      setImoveis(lista);
      setVisitas(vs);
      setCarregando(false);
    })();
  }, [arquivados, cicloId, ciclos]);

  const inspecionados = useMemo(
    () => new Set(visitas.filter((v) => v.inspecao_efetiva).map((v) => v.imovel_id)),
    [visitas],
  );
  const comTentativa = useMemo(() => new Set(visitas.map((v) => v.imovel_id)), [visitas]);

  const bairros = useMemo(
    () => [...new Set(imoveis.map((i) => i.bairro).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [imoveis],
  );

  const filtrados = useMemo(() => {
    const termo = normalizar(busca);
    return imoveis.filter((i) => {
      if (bairro && i.bairro !== bairro) return false;
      if (tipo && i.tipo !== tipo) return false;
      if (situacao === 'inspecionado' && !inspecionados.has(i.id)) return false;
      if (situacao === 'tentativa' && !(comTentativa.has(i.id) && !inspecionados.has(i.id))) return false;
      if (situacao === 'pendente' && (comTentativa.has(i.id) || inspecionados.has(i.id))) return false;
      if (!termo) return true;
      return normalizar(
        [i.codigo, i.logradouro, i.numero, i.bairro, i.quadra, i.lote, i.identificacao_alternativa].join(' '),
      ).includes(termo);
    });
  }, [imoveis, busca, bairro, tipo, situacao, inspecionados, comTentativa]);

  const limparFiltros = () => {
    setBusca('');
    setBairro('');
    setTipo('');
    setSituacao('');
  };

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        eyebrow="Território"
        title="Imóveis"
        description="Unidades cadastradas no território. A situação é calculada pelo ciclo ativo."
        action={
          <Link to="/imoveis/novo" className={btnPrimary}>
            <Plus className="h-4 w-4" /> Novo imóvel
          </Link>
        }
      />

      <div className="surface space-y-3 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por código, logradouro, bairro..."
            className={`${inputCls} pl-10`}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          <select value={cicloId} onChange={(e) => setCicloId(e.target.value)} className={selectCls}>
            <option value="">Ciclo ativo</option>
            {ciclos.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
          <select value={bairro} onChange={(e) => setBairro(e.target.value)} className={selectCls}>
            <option value="">Bairro: todos</option>
            {bairros.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={selectCls}>
            <option value="">Tipo: todos</option>
            {TIPOS_IMOVEL.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <select value={situacao} onChange={(e) => setSituacao(e.target.value)} className={selectCls}>
            <option value="">Situação: todas</option>
            {SITUACOES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 rounded-xl border border-input bg-card px-3 py-2.5 text-[12.5px] font-medium">
            <input
              type="checkbox"
              checked={arquivados}
              onChange={(e) => setArquivados(e.target.checked)}
              className="h-4 w-4 accent-[hsl(var(--primary))]"
            />
            Incluir arquivados
          </label>
        </div>
        <div className="flex items-center justify-between text-[11.5px] text-muted-foreground">
          <span>
            {filtrados.length} imóvel(is) · {ciclo ? `ciclo ${ciclo.nome}` : 'sem ciclo ativo'}
          </span>
          {(busca || bairro || tipo || situacao) && (
            <button onClick={limparFiltros} className={btnGhost}>
              <X className="h-3.5 w-3.5" /> limpar filtros
            </button>
          )}
        </div>
      </div>

      {carregando ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[86px] animate-pulse rounded-2xl bg-secondary" />
          ))}
        </div>
      ) : filtrados.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={imoveis.length === 0 ? 'Nenhum imóvel cadastrado' : 'Nenhum resultado'}
          description={
            imoveis.length === 0
              ? 'Comece cadastrando a primeira unidade do seu território.'
              : 'Ajuste a busca ou os filtros para encontrar o imóvel desejado.'
          }
          action={
            imoveis.length === 0 ? (
              <Link to="/imoveis/novo" className={btnPrimary}>
                <Plus className="h-4 w-4" /> Cadastrar imóvel
              </Link>
            ) : null
          }
        />
      ) : (
        <ul className="space-y-2">
          {filtrados.map((i) => {
            const inspecionado = inspecionados.has(i.id);
            const situacaoAtual = inspecionado ? 'inspecionado' : comTentativa.has(i.id) ? 'tentativa' : 'pendente';
            return (
              <li key={i.id}>
                <Link
                  to={`/imoveis/${i.id}`}
                  className="surface flex items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm"
                >
                  {i.fotos_fachada?.[0] ? (
                    <img src={i.fotos_fachada[0]} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" loading="lazy" />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-[10px] font-bold text-primary">
                      {i.codigo?.replace('IMV-', '') || '—'}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-bold">
                      {i.logradouro || i.identificacao_alternativa || 'Sem endereço'}
                      {i.numero ? `, ${i.numero}` : ''}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                      {i.bairro || 'bairro não informado'}
                      {i.quadra ? ` · Q ${i.quadra}` : ''}
                      {i.lote ? ` · L ${i.lote}` : ''}
                      {!i.ativo ? ' · arquivado' : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={tipoTone[i.tipo]}>{label(TIPOS_IMOVEL, i.tipo)}</Badge>
                    {situacaoAtual === 'inspecionado' && <Badge tone="green">inspecionado</Badge>}
                    {situacaoAtual === 'tentativa' && <Badge tone="yellow">sem inspeção</Badge>}
                    {situacaoAtual === 'pendente' && <Badge tone="gray">pendente</Badge>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
