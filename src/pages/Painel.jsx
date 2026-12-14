import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, CheckCircle2, CircleSlash, Ban, CalendarClock, AlertTriangle,
  CalendarCheck2, Plus, ClipboardPlus, BarChart3, ArrowRight, RefreshCw,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr, calcularMetricas } from '@/lib/dados';
import { fmtData, retornoAtrasado, diaLocal, isoHoje } from '@/lib/ace';
import Stat from '@/components/ace/Stat';
import Badge from '@/components/ace/Badge';
import VisitasHojeModal from '@/components/painel/VisitasHojeModal';

const atalhos = [
  { to: '/imoveis/novo', label: 'Novo imóvel', icon: Plus, desc: 'Cadastrar unidade' },
  { to: '/imoveis', label: 'Nova visita', icon: ClipboardPlus, desc: 'Escolher imóvel' },
  { to: '/retornos', label: 'Retornos', icon: CalendarClock, desc: 'Pendências e agenda' },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3, desc: 'Filtrar e exportar' },
];

export default function Painel() {
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [hojeAberto, setHojeAberto] = useState(false);

  const carregar = async () => {
    const ciclos = arr(await base44.entities.Ciclo.filter({ status: 'ativo' }, { limit: 1 }));
    const ciclo = ciclos[0] || null;
    const imoveis = arr(await base44.entities.Imovel.filter({ ativo: true }, { limit: 500 }));
    const elegiveis = ciclo
      ? arr(await base44.entities.ImovelCiclo.filter({ ciclo_id: ciclo.id }, { limit: 1000 }))
      : [];
    const filtroVisita = { status: { $in: ['finalizada', 'corrigida'] } };
    if (ciclo) filtroVisita.ciclo_id = ciclo.id;
    const visitas = arr(await base44.entities.Visita.filter(filtroVisita, { limit: 1000 }));
    const retornos = arr(
      await base44.entities.Retorno.filter(
        { status: { $in: ['pendente_agendamento', 'programado'] } },
        { limit: 200 },
      ),
    );
    setDados({ ciclo, imoveis, elegiveis, visitas, retornos, metricas: calcularMetricas({ imoveis, elegiveis, visitas, retornos }) });
    setCarregando(false);
  };

  useEffect(() => {
    carregar();
  }, []);

  if (carregando || !dados) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-secondary" />
        <div className="h-32 animate-pulse rounded-2xl bg-secondary" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-[104px] animate-pulse rounded-2xl bg-secondary" />
          ))}
        </div>
      </div>
    );
  }

  const { ciclo, metricas, retornos, imoveis, visitas } = dados;
  const hoje = isoHoje();
  const visitasHoje = visitas
    .filter((v) => diaLocal(v.data_hora_inicio) === hoje)
    .sort((a, b) => String(b.data_hora_inicio || '').localeCompare(String(a.data_hora_inicio || '')));
  const proximos = [...retornos]
    .sort((a, b) => String(a.data_prevista || '9999').localeCompare(String(b.data_prevista || '9999')))
    .slice(0, 3);

  return (
    <div className="animate-rise space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-[3px] rounded-full bg-primary/70" />
            <p className="text-[12.5px] font-semibold text-primary/80">Meu território</p>
          </div>
          <h1 className="page-title mt-1.5">Painel do ciclo</h1>
          <div className="mt-2 flex items-center gap-2">
            {ciclo ? (
              <>
                <Badge tone="green">Ciclo ativo</Badge>
                <span className="text-[12.5px] font-semibold">{ciclo.nome}</span>
                <span className="text-[11.5px] text-muted-foreground">
                  {fmtData(ciclo.data_inicio)} — {ciclo.data_fim ? fmtData(ciclo.data_fim) : 'em aberto'}
                </span>
              </>
            ) : (
              <span className="text-[12.5px] text-muted-foreground">Nenhum ciclo ativo.</span>
            )}
          </div>
        </div>
        <Link to="/ciclos" className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-[12.5px] font-semibold transition-colors hover:bg-secondary">
          <RefreshCw className="h-3.5 w-3.5" /> Ciclos
        </Link>
      </div>

      <div className="surface relative overflow-hidden p-5">
        <div
          className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-[0.07]"
          style={{ background: 'radial-gradient(circle, hsl(var(--primary)) 0%, transparent 70%)' }}
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-muted-foreground">Cobertura do território neste ciclo</p>
            <p className="mt-2.5 text-[13px] leading-relaxed text-foreground/80">
              <span className="font-bold text-foreground">{metricas.inspecionados}</span> de{' '}
              <span className="font-bold text-foreground">{metricas.elegiveis}</span> imóveis elegíveis já receberam
              inspeção efetiva.
            </p>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Cobertura = inspecionados ÷ elegíveis × 100{ciclo ? '' : ' · nenhum ciclo ativo no momento'}
            </p>
          </div>

          <div className="relative flex h-[104px] w-[104px] shrink-0 items-center justify-center">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--secondary))" strokeWidth="9" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 42}
                strokeDashoffset={2 * Math.PI * 42 * (1 - metricas.cobertura / 100)}
                className="transition-[stroke-dashoffset] duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-heading text-[22px] font-extrabold leading-none">{metricas.cobertura}%</span>
              <span className="mt-0.5 text-[9.5px] font-semibold text-muted-foreground">coberto</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Imóveis cadastrados" value={metricas.cadastrados} hint="ativos no território" icon={Building2} tone="neutral" />
        <Stat label="Elegíveis no ciclo" value={metricas.elegiveis} hint="snapshot do ciclo ativo" icon={CheckCircle2} tone="neutral" />
        <Stat label="Inspecionados" value={metricas.inspecionados} hint="imóveis distintos" icon={CheckCircle2} tone="success" />
        <Stat label="Não inspecionados" value={metricas.naoInspecionados} hint="pendentes no ciclo" icon={CircleSlash} tone="warning" />
        <Stat label="Fechados / recusa" value={metricas.fechadosRecusa} hint="tentativas sem inspeção" icon={Ban} tone="danger" />
        <Stat
          label="Visitas hoje"
          value={metricas.visitasHoje}
          hint="toque para ver e editar"
          icon={CalendarCheck2}
          tone="neutral"
          onClick={() => setHojeAberto(true)}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link to="/retornos" className="surface flex items-center justify-between p-4 transition-colors hover:bg-secondary/40">
          <div>
            <p className="flex items-center gap-2 text-[12px] font-semibold text-muted-foreground">
              <CalendarClock className="h-4 w-4" /> Retornos pendentes
            </p>
            <p className="mt-2 font-heading text-[26px] font-extrabold leading-none">{metricas.pendentes}</p>
          </div>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </Link>
        <Link to="/retornos" className="surface flex items-center justify-between border-destructive/25 bg-destructive/[0.04] p-4">
          <div>
            <p className="flex items-center gap-2 text-[12px] font-semibold text-destructive">
              <AlertTriangle className="h-4 w-4" /> Retornos atrasados
            </p>
            <p className="mt-2 font-heading text-[26px] font-extrabold leading-none text-destructive">{metricas.atrasados}</p>
          </div>
          <ArrowRight className="h-4 w-4 text-destructive/60" />
        </Link>
      </div>

      {proximos.length > 0 && (
        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
            <h2 className="text-[13px] font-bold">Próximos retornos</h2>
            <Link to="/retornos" className="text-[12px] font-semibold text-primary hover:underline">ver todos</Link>
          </div>
          <ul className="divide-y divide-border/60">
            {proximos.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{r.motivo}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {r.imovel_codigo || '—'} · {r.data_prevista ? fmtData(r.data_prevista) : 'sem data'}
                  </p>
                </div>
                {retornoAtrasado(r) ? <Badge tone="red">atrasado</Badge> : <Badge tone="blue">{r.prioridade}</Badge>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <div className="mb-3 flex items-center gap-2">
          <span className="h-3 w-[3px] rounded-full bg-primary/70" />
          <h2 className="text-[12.5px] font-semibold text-primary/80">Atalhos</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {atalhos.map(({ to, label, icon: Icon, desc }) => (
            <Link
              key={label}
              to={to}
              className="surface group flex flex-col gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-[17px] w-[17px]" strokeWidth={2} />
              </span>
              <span>
                <span className="block text-[13px] font-bold">{label}</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">{desc}</span>
              </span>
            </Link>
          ))}
        </div>
      </div>

      {imoveis.length === 0 && (
        <div className="surface flex flex-col items-center px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
            <Building2 className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <h3 className="mt-4 text-[15px] font-bold">Território sem imóveis</h3>
          <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
            Cadastre o primeiro imóvel para que os indicadores do ciclo comecem a ser calculados.
          </p>
          <Link to="/imoveis/novo" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground">
            Cadastrar imóvel <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      <VisitasHojeModal
        open={hojeAberto}
        onClose={() => setHojeAberto(false)}
        visitas={visitasHoje}
        onExcluida={carregar}
      />
    </div>
  );
}
