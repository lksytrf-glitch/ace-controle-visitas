import React, { useEffect, useState } from 'react';
import { Plus, RefreshCw, Play, Square, Users } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr } from '@/lib/dados';
import { STATUS_CICLO, label, fmtData, isoHoje } from '@/lib/ace';
import { inputCls, btnPrimary, btnSecondary, btnGhost } from '@/lib/ui';
import PageHeader from '@/components/ace/PageHeader';
import Badge from '@/components/ace/Badge';
import Field from '@/components/ace/Field';
import Modal from '@/components/ace/Modal';
import EmptyState from '@/components/ace/EmptyState';

const statusTone = { planejado: 'gray', ativo: 'green', encerrado: 'blue' };

export default function Ciclos() {
  const [ciclos, setCiclos] = useState([]);
  const [resumo, setResumo] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ nome: '', data_inicio: isoHoje(), data_fim: '', descricao: '' });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = async () => {
    setCarregando(true);
    const lista = arr(await base44.entities.Ciclo.list('-created_date', 100));
    const snapshots = arr(await base44.entities.ImovelCiclo.list('-created_date', 2000));
    const visitas = arr(await base44.entities.Visita.filter({ status: { $in: ['finalizada', 'corrigida'] } }, { limit: 2000 }));
    const mapa = {};
    lista.forEach((c) => {
      const elegs = snapshots.filter((s) => s.ciclo_id === c.id && s.elegivel);
      const ids = new Set(elegs.map((s) => s.imovel_id));
      const insp = new Set(visitas.filter((v) => v.ciclo_id === c.id && v.inspecao_efetiva && ids.has(v.imovel_id)).map((v) => v.imovel_id));
      mapa[c.id] = { elegiveis: ids.size, inspecionados: insp.size };
    });
    setCiclos(lista);
    setResumo(mapa);
    setCarregando(false);
  };

  useEffect(() => { carregar(); }, []);

  const criar = async () => {
    if (!form.nome.trim()) { setErro('Informe o nome do ciclo.'); return; }
    setSalvando(true);
    try {
      await base44.entities.Ciclo.create({ ...form, status: 'planejado' });
      setModal(false);
      setForm({ nome: '', data_inicio: isoHoje(), data_fim: '', descricao: '' });
      carregar();
    } finally {
      setSalvando(false);
    }
  };

  const ativar = async (ciclo) => {
    const ativos = ciclos.filter((c) => c.status === 'ativo');
    if (ativos.length > 0) {
      setErro(`Encerre o ciclo ativo (${ativos[0].nome}) antes de ativar outro.`);
      return;
    }
    setErro('');
    await base44.entities.Ciclo.update(ciclo.id, { status: 'ativo' });
    const imoveis = arr(await base44.entities.Imovel.filter({ ativo: true }, { limit: 1000 }));
    const existentes = arr(await base44.entities.ImovelCiclo.filter({ ciclo_id: ciclo.id }, { limit: 2000 }));
    const jaTem = new Set(existentes.map((e) => e.imovel_id));
    const novos = imoveis
      .filter((i) => !jaTem.has(i.id))
      .map((i) => ({ ciclo_id: ciclo.id, imovel_id: i.id, codigo_imovel: i.codigo, elegivel: true }));
    if (novos.length) await base44.entities.ImovelCiclo.bulkCreate(novos);
    carregar();
  };

  const encerrar = async (ciclo) => {
    await base44.entities.Ciclo.update(ciclo.id, { status: 'encerrado', data_fim: ciclo.data_fim || isoHoje() });
    carregar();
  };

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        eyebrow="Operação"
        title="Ciclos"
        description="Apenas um ciclo ativo por vez. Cada visita fica vinculada ao ciclo do momento e o histórico anterior é preservado."
        action={
          <button onClick={() => { setErro(''); setModal(true); }} className={btnPrimary}>
            <Plus className="h-4 w-4" /> Novo ciclo
          </button>
        }
      />

      {erro && (
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-[12.5px] font-medium text-destructive">
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="space-y-2">{[0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-secondary" />)}</div>
      ) : ciclos.length === 0 ? (
        <EmptyState
          icon={RefreshCw}
          title="Nenhum ciclo criado"
          description="Crie o primeiro ciclo e ative para começar a medir a cobertura do território."
          action={<button onClick={() => setModal(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Criar ciclo</button>}
        />
      ) : (
        <ul className="space-y-2">
          {ciclos.map((c) => {
            const r = resumo[c.id] || { elegiveis: 0, inspecionados: 0 };
            const cobertura = r.elegiveis ? Math.round((r.inspecionados / r.elegiveis) * 100) : 0;
            return (
              <li key={c.id} className="surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone={statusTone[c.status]}>{label(STATUS_CICLO, c.status)}</Badge>
                      <p className="text-[13.5px] font-bold">{c.nome}</p>
                    </div>
                    <p className="mt-1 text-[11.5px] text-muted-foreground">
                      {fmtData(c.data_inicio)} — {c.data_fim ? fmtData(c.data_fim) : 'em aberto'}
                      {c.descricao ? ` · ${c.descricao}` : ''}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                      <Users className="h-3.5 w-3.5" /> {r.inspecionados} de {r.elegiveis} imóveis elegíveis inspecionados ({cobertura}%)
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {c.status !== 'ativo' && c.status !== 'encerrado' && (
                      <button onClick={() => ativar(c)} className={btnSecondary}>
                        <Play className="h-3.5 w-3.5" /> Ativar
                      </button>
                    )}
                    {c.status === 'ativo' && (
                      <button onClick={() => encerrar(c)} className={btnSecondary}>
                        <Square className="h-3.5 w-3.5" /> Encerrar
                      </button>
                    )}
                    {c.status === 'encerrado' && (
                      <button onClick={() => ativar(c)} className={btnGhost}>Reativar</button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Novo ciclo"
        description="Ao ativar, será criado o snapshot dos imóveis elegíveis do território."
        footer={
          <>
            <button onClick={() => setModal(false)} className={btnSecondary}>Cancelar</button>
            <button onClick={criar} disabled={salvando} className={btnPrimary}>Criar ciclo</button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Nome do ciclo">
            <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className={inputCls} placeholder="Ex.: Ciclo 2026/1" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Início">
              <input type="date" value={form.data_inicio} onChange={(e) => setForm({ ...form, data_inicio: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Fim (opcional)">
              <input type="date" value={form.data_fim} onChange={(e) => setForm({ ...form, data_fim: e.target.value })} className={inputCls} />
            </Field>
          </div>
          <Field label="Descrição">
            <textarea value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} rows={3} className={inputCls} />
          </Field>
          {erro && <p className="text-[12px] font-medium text-destructive">{erro}</p>}
        </div>
      </Modal>
    </div>
  );
}
