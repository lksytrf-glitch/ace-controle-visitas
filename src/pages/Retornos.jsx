import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CalendarClock, AlertTriangle, CheckCircle2, XCircle, CalendarPlus, ClipboardPlus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr } from '@/lib/dados';
import {
  MOTIVOS_RETORNO, PRIORIDADES, STATUS_RETORNO, label, fmtData, fmtDataHora, retornoAtrasado, isoHoje,
} from '@/lib/ace';
import { inputCls, selectCls, btnPrimary, btnSecondary, btnGhost, btnDanger } from '@/lib/ui';
import { statusRetornoTone, prioridadeTone } from '@/lib/tons';
import PageHeader from '@/components/ace/PageHeader';
import Badge from '@/components/ace/Badge';
import Field from '@/components/ace/Field';
import EmptyState from '@/components/ace/EmptyState';
import Modal from '@/components/ace/Modal';

export default function Retornos() {
  const [retornos, setRetornos] = useState([]);
  const [imoveis, setImoveis] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState('pendentes');
  const [somenteAtrasados, setSomenteAtrasados] = useState(false);
  const [modal, setModal] = useState(null);
  const [selecionado, setSelecionado] = useState(null);
  const [form, setForm] = useState({ imovel_id: '', motivo: '', descricao: '', prioridade: 'normal', data_prevista: '' });
  const [dataProgramar, setDataProgramar] = useState('');
  const [justificativa, setJustificativa] = useState('');
  const [visitaConclusao, setVisitaConclusao] = useState('');
  const [visitasImovel, setVisitasImovel] = useState([]);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = async () => {
    setCarregando(true);
    const [r, i] = await Promise.all([
      base44.entities.Retorno.filter({}, { sort: 'data_prevista', limit: 300 }),
      base44.entities.Imovel.filter({ ativo: true }, { limit: 500 }),
    ]);
    setRetornos(arr(r));
    setImoveis(arr(i));
    setCarregando(false);
  };

  useEffect(() => { carregar(); }, []);

  const codigoImovel = useMemo(() => {
    const mapa = {};
    imoveis.forEach((i) => { mapa[i.id] = i.codigo; });
    return mapa;
  }, [imoveis]);

  const lista = useMemo(() => {
    let l = retornos;
    if (filtro === 'pendentes') l = l.filter((r) => ['pendente_agendamento', 'programado'].includes(r.status));
    else if (filtro !== 'todos') l = l.filter((r) => r.status === filtro);
    if (somenteAtrasados) l = l.filter(retornoAtrasado);
    return l;
  }, [retornos, filtro, somenteAtrasados]);

  const abrirNovo = () => {
    setForm({ imovel_id: '', motivo: '', descricao: '', prioridade: 'normal', data_prevista: '' });
    setErro('');
    setModal('novo');
  };

  const criar = async () => {
    if (!form.imovel_id) { setErro('Selecione o imóvel.'); return; }
    if (!form.motivo) { setErro('Informe o motivo do retorno.'); return; }
    setSalvando(true);
    try {
      await base44.entities.Retorno.create({
        ...form,
        imovel_codigo: codigoImovel[form.imovel_id] || '',
        status: form.data_prevista ? 'programado' : 'pendente_agendamento',
      });
      setModal(null);
      carregar();
    } finally {
      setSalvando(false);
    }
  };

  const programar = async () => {
    if (!dataProgramar) { setErro('Informe a data prevista.'); return; }
    setSalvando(true);
    try {
      await base44.entities.Retorno.update(selecionado.id, { data_prevista: dataProgramar, status: 'programado' });
      setModal(null);
      carregar();
    } finally {
      setSalvando(false);
    }
  };

  const abrirConcluir = async (r) => {
    setSelecionado(r);
    setJustificativa('');
    setVisitaConclusao('');
    setErro('');
    setModal('concluir');
    const vs = await base44.entities.Visita.filter(
      { imovel_id: r.imovel_id, status: { $in: ['finalizada', 'corrigida'] } },
      { sort: '-data_hora_inicio', limit: 50 },
    );
    setVisitasImovel(arr(vs));
  };

  const concluir = async () => {
    if (!visitaConclusao && !justificativa.trim()) {
      setErro('Conclusão administrativa exige justificativa.');
      return;
    }
    setSalvando(true);
    try {
      await base44.entities.Retorno.update(selecionado.id, {
        status: 'concluido',
        visita_conclusao_id: visitaConclusao || '',
        justificativa: justificativa || '',
        resolvido_em: new Date().toISOString(),
      });
      setModal(null);
      carregar();
    } finally {
      setSalvando(false);
    }
  };

  const cancelar = async () => {
    if (!justificativa.trim()) { setErro('Cancelamento exige justificativa.'); return; }
    setSalvando(true);
    try {
      await base44.entities.Retorno.update(selecionado.id, { status: 'cancelado', justificativa, resolvido_em: new Date().toISOString() });
      setModal(null);
      carregar();
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        eyebrow="Pendências"
        title="Retornos"
        description="Pendências de revisita. Uma nova visita não conclui a pendência automaticamente."
        action={
          <button onClick={abrirNovo} className={btnPrimary}>
            <Plus className="h-4 w-4" /> Novo retorno
          </button>
        }
      />

      <div className="surface flex flex-wrap items-center gap-2 p-3">
        <select value={filtro} onChange={(e) => setFiltro(e.target.value)} className={`${selectCls} max-w-[220px]`}>
          <option value="pendentes">Pendentes</option>
          <option value="pendente_agendamento">Pendente de agendamento</option>
          <option value="programado">Programados</option>
          <option value="concluido">Concluídos</option>
          <option value="cancelado">Cancelados</option>
          <option value="todos">Todos</option>
        </select>
        <label className="flex items-center gap-2 rounded-xl border border-input bg-card px-3 py-2.5 text-[12.5px] font-medium">
          <input type="checkbox" checked={somenteAtrasados} onChange={(e) => setSomenteAtrasados(e.target.checked)} className="h-4 w-4 accent-[hsl(var(--primary))]" />
          Somente atrasados
        </label>
        <span className="ml-auto text-[11.5px] text-muted-foreground">{lista.length} registro(s)</span>
      </div>

      {carregando ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-[92px] animate-pulse rounded-2xl bg-secondary" />)}</div>
      ) : lista.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Nenhum retorno nesta visão"
          description="Retornos são criados ao finalizar uma visita que precise de revisita, ou manualmente."
          action={<button onClick={abrirNovo} className={btnPrimary}><Plus className="h-4 w-4" /> Criar retorno</button>}
        />
      ) : (
        <ul className="space-y-2">
          {lista.map((r) => (
            <li key={r.id} className={`surface p-4 ${retornoAtrasado(r) ? 'border-destructive/30 bg-destructive/[0.03]' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={statusRetornoTone[r.status]}>{label(STATUS_RETORNO, r.status)}</Badge>
                    <Badge tone={prioridadeTone[r.prioridade]}>{label(PRIORIDADES, r.prioridade)}</Badge>
                    {retornoAtrasado(r) && <Badge tone="red"><AlertTriangle className="h-3 w-3" /> atrasado</Badge>}
                  </div>
                  <p className="mt-1.5 text-[13.5px] font-bold">{r.motivo}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    <Link to={`/imoveis/${r.imovel_id}`} className="font-semibold text-primary hover:underline">
                      {r.imovel_codigo || codigoImovel[r.imovel_id] || 'imóvel'}
                    </Link>
                    {' · '}
                    {r.data_prevista ? fmtData(r.data_prevista) : 'pendente de agendamento'}
                    {r.descricao ? ` · ${r.descricao}` : ''}
                  </p>
                  {r.justificativa && (
                    <p className="mt-1 text-[11px] text-muted-foreground">Justificativa: {r.justificativa}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link to={`/visitas/nova?imovel=${r.imovel_id}`} className={btnGhost}>
                    <ClipboardPlus className="h-3.5 w-3.5" /> nova visita
                  </Link>
                  {['pendente_agendamento', 'programado'].includes(r.status) && (
                    <>
                      <button
                        onClick={() => { setSelecionado(r); setDataProgramar(r.data_prevista || isoHoje()); setErro(''); setModal('programar'); }}
                        className={btnGhost}
                      >
                        <CalendarPlus className="h-3.5 w-3.5" /> programar
                      </button>
                      <button onClick={() => abrirConcluir(r)} className={btnGhost}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> concluir
                      </button>
                      <button onClick={() => { setSelecionado(r); setJustificativa(''); setErro(''); setModal('cancelar'); }} className={btnGhost}>
                        <XCircle className="h-3.5 w-3.5" /> cancelar
                      </button>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={modal === 'novo'}
        onClose={() => setModal(null)}
        title="Novo retorno"
        description="Vincule a pendência a um imóvel do território."
        footer={
          <>
            <button onClick={() => setModal(null)} className={btnSecondary}>Cancelar</button>
            <button onClick={criar} disabled={salvando} className={btnPrimary}>Criar retorno</button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Imóvel">
            <select value={form.imovel_id} onChange={(e) => setForm({ ...form, imovel_id: e.target.value })} className={selectCls}>
              <option value="">Selecione</option>
              {imoveis.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.codigo} — {i.logradouro || i.identificacao_alternativa} {i.numero || ''}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Motivo">
              <select value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} className={selectCls}>
                <option value="">Selecione</option>
                {MOTIVOS_RETORNO.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Prioridade">
              <select value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value })} className={selectCls}>
                {PRIORIDADES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Data prevista (opcional)" hint="Sem data fica pendente de agendamento">
            <input type="date" value={form.data_prevista} onChange={(e) => setForm({ ...form, data_prevista: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Descrição">
            <textarea value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} rows={3} className={inputCls} />
          </Field>
          {erro && <p className="text-[12px] font-medium text-destructive">{erro}</p>}
        </div>
      </Modal>

      <Modal
        open={modal === 'programar'}
        onClose={() => setModal(null)}
        title="Programar retorno"
        footer={
          <>
            <button onClick={() => setModal(null)} className={btnSecondary}>Cancelar</button>
            <button onClick={programar} disabled={salvando} className={btnPrimary}>Salvar data</button>
          </>
        }
      >
        <Field label="Data prevista">
          <input type="date" value={dataProgramar} onChange={(e) => setDataProgramar(e.target.value)} className={inputCls} />
        </Field>
        {erro && <p className="mt-2 text-[12px] font-medium text-destructive">{erro}</p>}
      </Modal>

      <Modal
        open={modal === 'concluir'}
        onClose={() => setModal(null)}
        title="Concluir retorno"
        description="Vincule a visita que resolveu a pendência ou registre a conclusão administrativa com justificativa."
        footer={
          <>
            <button onClick={() => setModal(null)} className={btnSecondary}>Cancelar</button>
            <button onClick={concluir} disabled={salvando} className={btnPrimary}>Concluir</button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Visita de conclusão (opcional)">
            <select value={visitaConclusao} onChange={(e) => setVisitaConclusao(e.target.value)} className={selectCls}>
              <option value="">Sem vínculo de visita</option>
              {visitasImovel.map((v) => (
                <option key={v.id} value={v.id}>{fmtDataHora(v.data_hora_inicio)}</option>
              ))}
            </select>
          </Field>
          <Field label="Justificativa" hint="Obrigatória na conclusão administrativa">
            <textarea value={justificativa} onChange={(e) => setJustificativa(e.target.value)} rows={3} className={inputCls} />
          </Field>
          {erro && <p className="text-[12px] font-medium text-destructive">{erro}</p>}
        </div>
      </Modal>

      <Modal
        open={modal === 'cancelar'}
        onClose={() => setModal(null)}
        title="Cancelar retorno"
        footer={
          <>
            <button onClick={() => setModal(null)} className={btnSecondary}>Voltar</button>
            <button onClick={cancelar} disabled={salvando} className={btnDanger}>Cancelar retorno</button>
          </>
        }
      >
        <Field label="Justificativa" hint="Obrigatória">
          <textarea value={justificativa} onChange={(e) => setJustificativa(e.target.value)} rows={3} className={inputCls} />
        </Field>
        {erro && <p className="mt-2 text-[12px] font-medium text-destructive">{erro}</p>}
      </Modal>
    </div>
  );
}
