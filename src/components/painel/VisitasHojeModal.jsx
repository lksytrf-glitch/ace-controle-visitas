import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, CalendarCheck2, Trash2, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import Modal from '@/components/ace/Modal';
import Badge from '@/components/ace/Badge';
import { label, SITUACOES_ACESSO, RESULTADOS } from '@/lib/ace';
import { situacaoTone, resultadoTone } from '@/lib/tons';
import { btnSecondary } from '@/lib/ui';

const hora = (valor) => {
  if (!valor) return '--:--';
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

const endereco = (im) => {
  if (!im) return null;
  return [im.logradouro || im.identificacao_alternativa, im.numero].filter(Boolean).join(', ') || 'Sem endereço';
};

export default function VisitasHojeModal({ open, onClose, visitas = [], onExcluida }) {
  const [imoveis, setImoveis] = useState({});
  const [alvo, setAlvo] = useState(null);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    if (!open) return;
    const ids = [...new Set(visitas.map((v) => v.imovel_id))].filter(Boolean);
    if (!ids.length) return;
    Promise.all(ids.map((id) => base44.entities.Imovel.get(id).catch(() => null))).then((lista) => {
      const mapa = {};
      lista.forEach((i) => {
        if (i) mapa[i.id] = i;
      });
      setImoveis(mapa);
    });
  }, [open, visitas]);

  const fechar = () => {
    setAlvo(null);
    onClose();
  };

  const excluir = async () => {
    if (!alvo || excluindo) return;
    setExcluindo(true);
    try {
      await Promise.all([
        base44.entities.DepositoInspecionado.deleteMany({ visita_id: alvo.id }),
        base44.entities.Procedimento.deleteMany({ visita_id: alvo.id }),
        base44.entities.Amostra.deleteMany({ visita_id: alvo.id }),
        base44.entities.Retorno.deleteMany({
          visita_origem_id: alvo.id,
          status: { $in: ['pendente_agendamento', 'programado'] },
        }),
      ]);
      await base44.entities.Visita.delete(alvo.id);
      await base44.entities.Auditoria.create({
        entidade: 'Visita',
        registro_id: alvo.id,
        acao: 'exclusao',
        detalhe: `Visita de ${endereco(imoveis[alvo.imovel_id]) || alvo.imovel_codigo || alvo.imovel_id}`,
      });
      setAlvo(null);
      await onExcluida?.();
    } finally {
      setExcluindo(false);
    }
  };

  if (alvo) {
    return (
      <Modal
        open={open}
        onClose={fechar}
        title="Excluir visita?"
        description="Esta ação não pode ser desfeita. Depósitos, procedimentos, amostras e a pendência de retorno gerada por esta visita também serão excluídos."
        footer={
          <>
            <button onClick={() => setAlvo(null)} disabled={excluindo} className={btnSecondary}>
              Cancelar
            </button>
            <button
              onClick={excluir}
              disabled={excluindo}
              className="inline-flex items-center gap-1.5 rounded-xl bg-destructive px-3.5 py-2 text-[13px] font-semibold text-destructive-foreground disabled:opacity-60"
            >
              {excluindo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {excluindo ? 'Excluindo...' : 'Excluir visita'}
            </button>
          </>
        }
      >
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-[12.5px] leading-relaxed text-destructive">
          {endereco(imoveis[alvo.imovel_id]) || alvo.imovel_codigo || 'Imóvel'} · {hora(alvo.data_hora_inicio)}
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={fechar}
      title="Visitas de hoje"
      description="Visitas finalizadas registradas hoje no ciclo ativo. Abra uma visita para corrigir os dados."
    >
      {visitas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
          <CalendarCheck2 className="mx-auto h-5 w-5 text-muted-foreground" strokeWidth={1.8} />
          <p className="mt-2 text-[13px] font-semibold">Nenhuma visita registrada hoje</p>
          <p className="mt-1 text-[12px] text-muted-foreground">As visitas finalizadas hoje aparecem aqui.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border/60">
          {visitas.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold">
                  {endereco(imoveis[v.imovel_id]) || v.imovel_codigo || 'Imóvel sem endereço'}
                </p>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  {imoveis[v.imovel_id]?.bairro || '—'} · {hora(v.data_hora_inicio)}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone={situacaoTone[v.situacao_acesso]}>{label(SITUACOES_ACESSO, v.situacao_acesso)}</Badge>
                  <Badge tone={resultadoTone[v.resultado]}>{label(RESULTADOS, v.resultado)}</Badge>
                  {v.status === 'corrigida' && <Badge tone="blue">corrigida</Badge>}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  to={`/visitas/${v.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-2.5 py-1.5 text-[12px] font-semibold transition-colors hover:bg-secondary"
                >
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </Link>
                <button
                  onClick={() => setAlvo(v)}
                  aria-label="Excluir visita"
                  className="rounded-xl border border-border p-1.5 text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/5 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
