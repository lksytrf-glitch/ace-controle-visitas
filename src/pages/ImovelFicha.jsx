import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pencil, ClipboardPlus, Archive, RotateCcw, CalendarClock, FileText, Trash2, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr } from '@/lib/dados';
import {
  TIPOS_IMOVEL, SITUACOES_ACESSO, RESULTADOS, STATUS_RETORNO, PRIORIDADES,
  label, fmtData, fmtDataHora, retornoAtrasado,
} from '@/lib/ace';
import { btnPrimary, btnSecondary, btnDanger } from '@/lib/ui';
import { tipoTone, statusRetornoTone } from '@/lib/tons';
import Badge from '@/components/ace/Badge';
import Modal from '@/components/ace/Modal';
import HistoricoVisitas from '@/components/imovel/HistoricoVisitas';
import Fotos from '@/components/ace/Fotos';

function Linha({ rotulo, valor }) {
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{rotulo}</p>
      <p className="mt-0.5 text-[13px] font-medium">{valor || '—'}</p>
    </div>
  );
}

export default function ImovelFicha() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [imovel, setImovel] = useState(null);
  const [naoEncontrado, setNaoEncontrado] = useState(false);
  const [visitas, setVisitas] = useState([]);
  const [retornos, setRetornos] = useState([]);
  const [excluirAberto, setExcluirAberto] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const carregar = async () => {
    try {
      const [i, v, r] = await Promise.all([
        base44.entities.Imovel.get(id),
        base44.entities.Visita.filter({ imovel_id: id }, { sort: '-data_hora_inicio', limit: 200 }),
        base44.entities.Retorno.filter({ imovel_id: id }, { sort: '-created_date', limit: 100 }),
      ]);
      setImovel(i);
      setVisitas(arr(v));
      setRetornos(arr(r));
    } catch (e) {
      setNaoEncontrado(true);
    }
  };

  useEffect(() => { carregar(); }, [id]);

  const alternarAtivo = async () => {
    await base44.entities.Imovel.update(id, { ativo: !imovel.ativo });
    const ciclos = arr(await base44.entities.Ciclo.filter({ status: 'ativo' }, { limit: 1 }));
    if (ciclos[0]) {
      await base44.entities.ImovelCiclo.updateMany(
        { ciclo_id: ciclos[0].id, imovel_id: id },
        { $set: { elegivel: !imovel.ativo } },
      );
    }
    carregar();
  };

  const excluir = async () => {
    if (excluindo) return;
    setExcluindo(true);
    try {
      const idsVisitas = visitas.map((v) => v.id);
      await Promise.all([
        ...idsVisitas.flatMap((vid) => [
          base44.entities.DepositoInspecionado.deleteMany({ visita_id: vid }),
          base44.entities.Procedimento.deleteMany({ visita_id: vid }),
        ]),
        base44.entities.Amostra.deleteMany({ imovel_id: id }),
        base44.entities.Retorno.deleteMany({ imovel_id: id }),
        base44.entities.Visita.deleteMany({ imovel_id: id }),
        base44.entities.ImovelCiclo.deleteMany({ imovel_id: id }),
      ]);
      await base44.entities.Imovel.delete(id);
      await base44.entities.Auditoria.create({
        entidade: 'Imovel',
        registro_id: id,
        acao: 'exclusao',
        detalhe: `${imovel.codigo} · ${imovel.logradouro || imovel.identificacao_alternativa || 'sem endereço'}`,
      });
      navigate('/imoveis');
    } finally {
      setExcluindo(false);
    }
  };

  if (naoEncontrado) {
    return (
      <div className="surface p-6 text-center text-[13px] text-muted-foreground">
        Imóvel não encontrado. <Link to="/imoveis" className="font-semibold text-primary">Voltar aos imóveis</Link>
      </div>
    );
  }
  if (!imovel) return <div className="h-64 animate-pulse rounded-2xl bg-secondary" />;

  const finalizadas = visitas.filter((v) => v.status !== 'rascunho');
  const ultimaTentativa = finalizadas[0] || visitas[0];
  const ultimaInspecao = finalizadas.find((v) => v.inspecao_efetiva);
  const pendentes = retornos.filter((r) => ['pendente_agendamento', 'programado'].includes(r.status));

  return (
    <div className="animate-rise space-y-5">
      <Link to="/imoveis" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> imóveis
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {imovel.fotos_fachada?.[0] && (
            <img src={imovel.fotos_fachada[0]} alt="Frente do imóvel" className="h-16 w-16 shrink-0 rounded-xl border border-border object-cover sm:h-20 sm:w-20" />
          )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-secondary px-2 py-0.5 text-[10.5px] font-bold text-primary">{imovel.codigo}</span>
            <Badge tone={tipoTone[imovel.tipo]}>{label(TIPOS_IMOVEL, imovel.tipo)}</Badge>
            {!imovel.ativo && <Badge tone="gray">arquivado</Badge>}
          </div>
          <h1 className="page-title mt-2">
            {imovel.logradouro || imovel.identificacao_alternativa || 'Sem endereço'}
            {imovel.numero ? `, ${imovel.numero}` : ''}
          </h1>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            {[imovel.bairro, imovel.quadra && `Q ${imovel.quadra}`, imovel.lote && `L ${imovel.lote}`, imovel.municipio && `${imovel.municipio}/${imovel.uf || ''}`]
              .filter(Boolean)
              .join(' · ') || 'Localização não informada'}
          </p>
        </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/visitas/nova?imovel=${imovel.id}`} className={btnPrimary}>
            <ClipboardPlus className="h-4 w-4" /> Nova visita
          </Link>
          <Link to={`/imoveis/${imovel.id}/editar`} className={btnSecondary}>
            <Pencil className="h-3.5 w-3.5" /> Editar
          </Link>
          <button onClick={alternarAtivo} className={btnSecondary}>
            {imovel.ativo ? <Archive className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
            {imovel.ativo ? 'Arquivar' : 'Reativar'}
          </button>
          <button onClick={() => setExcluirAberto(true)} className={btnDanger}>
            <Trash2 className="h-3.5 w-3.5" /> Excluir
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="surface p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" /> Última tentativa
          </p>
          {ultimaTentativa ? (
            <div className="mt-2">
              <p className="text-[13px] font-bold">{fmtDataHora(ultimaTentativa.data_hora_inicio)}</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {label(SITUACOES_ACESSO, ultimaTentativa.situacao_acesso)}
                {ultimaTentativa.status === 'rascunho' ? ' · rascunho' : ''}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-[12.5px] text-muted-foreground">Nenhuma visita registrada.</p>
          )}
        </div>
        <div className="surface p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            <FileText className="h-3.5 w-3.5" /> Última inspeção efetiva
          </p>
          {ultimaInspecao ? (
            <div className="mt-2">
              <p className="text-[13px] font-bold">{fmtDataHora(ultimaInspecao.data_hora_inicio)}</p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">{label(RESULTADOS, ultimaInspecao.resultado)}</p>
            </div>
          ) : (
            <p className="mt-2 text-[12.5px] text-muted-foreground">Sem inspeção efetiva registrada.</p>
          )}
        </div>
      </div>

      <div className="surface p-4 md:p-5">
        <h2 className="text-[13px] font-bold">Dados do imóvel</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Linha rotulo="Logradouro" valor={imovel.logradouro} />
          <Linha rotulo="Número" valor={imovel.numero} />
          <Linha rotulo="Complemento" valor={imovel.complemento} />
          <Linha rotulo="Bairro" valor={imovel.bairro} />
          <Linha rotulo="Quadra / Lote" valor={[imovel.quadra, imovel.lote].filter(Boolean).join(' / ')} />
          <Linha rotulo="Município / UF" valor={[imovel.municipio, imovel.uf].filter(Boolean).join(' / ')} />
          <Linha rotulo="Ponto de referência" valor={imovel.ponto_referencia} />
          <Linha rotulo="Identificação alternativa" valor={imovel.identificacao_alternativa} />
          <Linha rotulo="Responsável" valor={imovel.responsavel_nome} />
          <Linha rotulo="Coordenadas" valor={imovel.latitude ? `${imovel.latitude}, ${imovel.longitude}` : ''} />
          <Linha rotulo="Observações" valor={imovel.observacoes} />
        </div>
        {imovel.fotos_fachada?.length > 0 && (
          <div className="mt-4 border-t border-border/60 pt-3">
            <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Frente do imóvel</p>
            <Fotos fotos={imovel.fotos_fachada} somenteLeitura />
          </div>
        )}
      </div>

      {pendentes.length > 0 && (
        <div className="surface overflow-hidden border-amber-200">
          <div className="border-b border-amber-200/70 bg-amber-50 px-4 py-2.5 text-[12px] font-bold text-amber-900">
            {pendentes.length} retorno(s) pendente(s)
          </div>
          <ul className="divide-y divide-border/60">
            {pendentes.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold">{r.motivo}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {r.data_prevista ? fmtData(r.data_prevista) : 'pendente de agendamento'} · prioridade {label(PRIORIDADES, r.prioridade).toLowerCase()}
                  </p>
                </div>
                {retornoAtrasado(r) && <Badge tone="red">atrasado</Badge>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <HistoricoVisitas imovelId={imovel.id} visitas={visitas} />

      {retornos.length > 0 && (
        <div className="surface overflow-hidden">
          <div className="border-b border-border/70 px-4 py-3">
            <h2 className="text-[13px] font-bold">Retornos deste imóvel</h2>
          </div>
          <ul className="divide-y divide-border/60">
            {retornos.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold">{r.motivo}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {r.data_prevista ? fmtData(r.data_prevista) : 'sem data'} · {r.descricao || 'sem descrição'}
                  </p>
                </div>
                <Badge tone={statusRetornoTone[r.status]}>{label(STATUS_RETORNO, r.status)}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={excluirAberto}
        onClose={() => setExcluirAberto(false)}
        title="Excluir imóvel?"
        description="Esta ação não pode ser desfeita. Visitas, depósitos, procedimentos, amostras e retornos deste imóvel também serão excluídos."
        footer={
          <>
            <button onClick={() => setExcluirAberto(false)} disabled={excluindo} className={btnSecondary}>
              Cancelar
            </button>
            <button onClick={excluir} disabled={excluindo} className={btnDanger}>
              {excluindo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {excluindo ? 'Excluindo...' : 'Excluir definitivamente'}
            </button>
          </>
        }
      >
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-[12.5px] leading-relaxed text-destructive">
          Imóvel {imovel.codigo} · {imovel.logradouro || imovel.identificacao_alternativa || 'sem endereço'}
          {imovel.numero ? `, ${imovel.numero}` : ''}
          <br />
          {visitas.length} visita(s) e {retornos.length} retorno(s) serão removidos.
        </div>
      </Modal>
    </div>
  );
}
