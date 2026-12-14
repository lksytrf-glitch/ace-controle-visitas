import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Save, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { arr } from '@/lib/dados';
import { inspecionaSituacao, fmtData, label, SITUACOES_ACESSO } from '@/lib/ace';
import { btnPrimary, btnSecondary } from '@/lib/ui';
import useConfig from '@/lib/useConfig';
import PassoAcesso from '@/components/visita/PassoAcesso';
import PassoAtendimento from '@/components/visita/PassoAtendimento';
import PassoDepositos from '@/components/visita/PassoDepositos';
import PassoProcedimentos from '@/components/visita/PassoProcedimentos';
import PassoRetorno from '@/components/visita/PassoRetorno';
import PassoRevisao from '@/components/visita/PassoRevisao';
import ResumoHistorico from '@/components/visita/ResumoHistorico';
import useAutoSalvar from '@/lib/useAutoSalvar';

const PASSOS = ['Acesso', 'Atendimento', 'Depósitos', 'Procedimentos', 'Retorno', 'Revisão'];

const novo = {
  situacao_acesso: '',
  quem_recebeu: '',
  nome_contato: '',
  observacoes_atendimento: '',
  encaminhamento: '',
  encaminhamento_detalhe: '',
  encaminhamento_foto: '',
  resultado: 'nao_avaliado',
  areas_nao_acessadas: '',
  observacoes: '',
  retorno_necessario: false,
  motivo_retorno: '',
  prioridade_retorno: 'normal',
  data_retorno: '',
  observacoes_retorno: '',
  status: 'rascunho',
};

const limpar = (o) => {
  const { id, created_by, created_by_id, created_date, updated_date, ...rest } = o;
  return rest;
};

const num = (v) => (v === '' || v === null || v === undefined ? 0 : Number(v));

export default function VisitaWizard() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { config } = useConfig();
  const [imovel, setImovel] = useState(null);
  const [visita, setVisita] = useState(null);
  const [depositos, setDepositos] = useState([]);
  const [procedimentos, setProcedimentos] = useState([]);
  const [passo, setPasso] = useState(0);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [statusOriginal, setStatusOriginal] = useState(null);
  const [justificativaCorrecao, setJustificativaCorrecao] = useState('');
  const [dataOriginal, setDataOriginal] = useState('');
  const [anteriores, setAnteriores] = useState([]);
  const [retornosPendentes, setRetornosPendentes] = useState([]);
  const imovelParam = searchParams.get('imovel');

  useEffect(() => {
    (async () => {
      try {
        if (id) {
          const v = await base44.entities.Visita.get(id);
          const [d, p, im] = await Promise.all([
            base44.entities.DepositoInspecionado.filter({ visita_id: id }, { limit: 200 }),
            base44.entities.Procedimento.filter({ visita_id: id }, { limit: 200 }),
            base44.entities.Imovel.get(v.imovel_id),
          ]);
          setVisita({ ...novo, ...v });
          setDepositos(arr(d).map((x) => ({ ...x, qtd_inspecionada: x.qtd_inspecionada ?? '', qtd_com_agua: x.qtd_com_agua ?? '', qtd_suspeita: x.qtd_suspeita ?? '' })));
          setProcedimentos(arr(p));
          setImovel(im);
          setStatusOriginal(v.status);
          setJustificativaCorrecao(v.correcao_justificativa || '');
          setDataOriginal(v.data_hora_inicio || '');
        } else {
          const imovelId = imovelParam;
          if (!imovelId) {
            navigate('/imoveis');
            return;
          }
          const [im, ciclos] = await Promise.all([
            base44.entities.Imovel.get(imovelId),
            base44.entities.Ciclo.filter({ status: 'ativo' }, { limit: 1 }),
          ]);
          const inicio = new Date().toISOString();
          setImovel(im);
          setDataOriginal(inicio);
          setVisita({
            ...novo,
            imovel_id: im.id,
            imovel_codigo: im.codigo,
            ciclo_id: arr(ciclos)[0]?.id,
            data_hora_inicio: inicio,
          });
        }
      } catch (e) {
        navigate('/imoveis');
      }
    })();
  }, [id, navigate, imovelParam]);

  useEffect(() => {
    if (!imovel?.id) return;
    (async () => {
      const [vs, rs] = await Promise.all([
        base44.entities.Visita.filter({ imovel_id: imovel.id }, { sort: '-data_hora_inicio', limit: 20 }),
        base44.entities.Retorno.filter(
          { imovel_id: imovel.id, status: { $in: ['pendente_agendamento', 'programado'] } },
          { limit: 50 },
        ),
      ]);
      setAnteriores(arr(vs).filter((v) => v.id !== id && v.id !== visita?.id));
      setRetornosPendentes(arr(rs));
    })();
  }, [imovel?.id, id]);

  const set = (campo, valor) => {
    setVisita((v) => ({ ...v, [campo]: valor }));
    autoSalvar.alterado();
  };

  const alterarDepositos = (v) => {
    setDepositos(v);
    autoSalvar.alterado();
  };

  const alterarProcedimentos = (v) => {
    setProcedimentos(v);
    autoSalvar.alterado();
  };

  const inspeciona = inspecionaSituacao(visita?.situacao_acesso);
  const ordem = useMemo(() => (inspeciona ? [0, 1, 2, 3, 4, 5] : [0, 1, 4, 5]), [inspeciona]);
  const idx = ordem.indexOf(passo);

  useEffect(() => {
    if (visita && ordem.indexOf(passo) === -1) setPasso(4);
  }, [ordem, passo, visita]);

  const dataAlterada = Boolean(
    dataOriginal && visita?.data_hora_inicio && new Date(dataOriginal).getTime() !== new Date(visita.data_hora_inicio).getTime(),
  );

  const validarPasso = (p) => {
    if (p === 0) {
      if (!visita.situacao_acesso) return 'Informe a situação de acesso.';
      if (dataAlterada && !visita.justificativa_data?.trim()) return 'Justifique a alteração da data/hora inicial.';
      return '';
    }
    if (p === 1) return visita.quem_recebeu ? '' : 'Informe quem recebeu a visita.';
    if (p === 2) {
      if (depositos.length === 0) return 'Registre ao menos um depósito inspecionado.';
      for (const d of depositos) {
        if (!d.categoria) return 'Cada depósito precisa de uma categoria.';
        const a = num(d.qtd_inspecionada);
        const b = num(d.qtd_com_agua);
        const c = num(d.qtd_suspeita);
        if ([a, b, c].some((n) => !Number.isInteger(n) || n < 0)) return 'Use inteiros maiores ou iguais a zero.';
        if (b > a) return 'Quantidade com água não pode exceder a quantidade inspecionada.';
        if (c > b) return 'Quantidade suspeita não pode exceder a quantidade com água.';
      }
      return '';
    }
    if (p === 3) {
      for (const pr of procedimentos) {
        if (!pr.tipo) return 'Selecione o tipo de cada procedimento.';
        if (pr.tipo === 'coleta' && !pr.amostra_identificacao?.trim()) return 'Coleta exige identificação da amostra.';
        if (pr.tipo === 'tratamento' && !pr.produto?.trim()) return 'Informe o produto utilizado no tratamento.';
      }
      return '';
    }
    if (p === 4) {
      if (visita.retorno_necessario && !visita.motivo_retorno) return 'Informe o motivo do retorno.';
      return '';
    }
    if (p === 5) {
      if (visita.resultado === 'amostra_coletada' && !procedimentos.some((pr) => pr.tipo === 'coleta' && pr.amostra_identificacao)) {
        return 'Resultado "amostra coletada" exige procedimento de coleta com identificação.';
      }
      if (statusOriginal && statusOriginal !== 'rascunho' && !justificativaCorrecao.trim()) {
        return 'Justifique a correção desta visita já finalizada.';
      }
      return '';
    }
    return '';
  };

  // Guarda o id criado para que salvamentos seguidos não dupliquem a visita.
  const idRef = useRef(id || null);
  const visitaRef = useRef(visita);
  visitaRef.current = visita;
  const depRef = useRef(depositos);
  depRef.current = depositos;
  const procRef = useRef(procedimentos);
  procRef.current = procedimentos;

  const persistirAgora = async (extra = {}) => {
    const dados = { ...visitaRef.current, ...extra };
    const atualId = dados.id || idRef.current;
    let registro;
    if (!atualId) {
      registro = await base44.entities.Visita.create(limpar(dados));
      idRef.current = registro.id;
      window.history.replaceState(null, '', `/visitas/${registro.id}`);
      setVisita((v) => ({ ...v, id: registro.id }));
    } else {
      registro = await base44.entities.Visita.update(atualId, limpar(dados));
      setVisita((v) => ({ ...v, ...registro }));
    }
    const visitaId = registro.id;

    await base44.entities.DepositoInspecionado.deleteMany({ visita_id: visitaId });
    const deps = depRef.current;
    if (deps.length) {
      await base44.entities.DepositoInspecionado.bulkCreate(
        deps.map((d) => ({
          ...limpar(d),
          visita_id: visitaId,
          qtd_inspecionada: num(d.qtd_inspecionada),
          qtd_com_agua: num(d.qtd_com_agua),
          qtd_suspeita: num(d.qtd_suspeita),
        })),
      );
    }

    await base44.entities.Procedimento.deleteMany({ visita_id: visitaId });
    const procs = procRef.current;
    if (procs.length) {
      await base44.entities.Procedimento.bulkCreate(
        procs.map((p) => ({
          ...limpar(p),
          visita_id: visitaId,
          qtd_eliminacao: p.qtd_eliminacao === '' ? undefined : num(p.qtd_eliminacao),
        })),
      );
    }
    return registro;
  };

  const filaRef = useRef(Promise.resolve());

  const persistir = (extra = {}) => {
    const tarefa = filaRef.current.then(() => persistirAgora(extra));
    filaRef.current = tarefa.catch(() => {});
    return tarefa;
  };

  const autoSalvar = useAutoSalvar(() => persistir({}), {
    bloqueado: salvando || finalizando,
  });

  const avancar = async () => {
    const problema = validarPasso(passo);
    if (problema) {
      setErro(problema);
      return;
    }
    setErro('');
    setSalvando(true);
    try {
      await persistir();
      autoSalvar.cancelar();
      setPasso(ordem[Math.min(idx + 1, ordem.length - 1)]);
    } finally {
      setSalvando(false);
    }
  };

  const salvarRascunho = async () => {
    if (salvando) return;
    setSalvando(true);
    try {
      await persistir();
      autoSalvar.cancelar();
      setErro('');
    } finally {
      setSalvando(false);
    }
  };

  const finalizar = async () => {
    if (finalizando) return;
    for (const p of ordem) {
      const problema = validarPasso(p);
      if (problema) {
        setPasso(p);
        setErro(problema);
        return;
      }
    }
    setErro('');
    setFinalizando(true);
    try {
      const agora = new Date().toISOString();
      const corrigindo = Boolean(statusOriginal && statusOriginal !== 'rascunho');
      const registro = await persistir({
        status: corrigindo ? 'corrigida' : 'finalizada',
        inspecao_efetiva: inspeciona,
        data_hora_fim: agora,
        correcao_justificativa: corrigindo ? justificativaCorrecao : '',
        corrigida_em: corrigindo ? agora : undefined,
      });

      let retornoId = registro.retorno_id;
      if (registro.retorno_necessario) {
        const payload = {
          imovel_id: registro.imovel_id,
          imovel_codigo: registro.imovel_codigo,
          visita_origem_id: registro.id,
          motivo: registro.motivo_retorno || 'Retorno solicitado na visita',
          descricao: registro.observacoes_retorno || '',
          prioridade: registro.prioridade_retorno || 'normal',
          data_prevista: registro.data_retorno || '',
          status: registro.data_retorno ? 'programado' : 'pendente_agendamento',
        };
        if (retornoId) {
          await base44.entities.Retorno.update(retornoId, payload).catch(async () => {
            const ret = await base44.entities.Retorno.create(payload);
            await base44.entities.Visita.update(registro.id, { retorno_id: ret.id });
          });
        } else {
          const ret = await base44.entities.Retorno.create(payload);
          retornoId = ret.id;
          await base44.entities.Visita.update(registro.id, { retorno_id: retornoId });
        }
      }

      const coletas = procedimentos.filter((p) => p.tipo === 'coleta' && p.amostra_identificacao);
      if (coletas.length) {
        const existentes = arr(await base44.entities.Amostra.filter({ visita_id: registro.id }, { limit: 100 }));
        const ids = new Set(existentes.map((a) => a.identificacao));
        const novas = coletas
          .filter((c) => !ids.has(c.amostra_identificacao))
          .map((c) => ({
            identificacao: c.amostra_identificacao,
            visita_id: registro.id,
            imovel_id: registro.imovel_id,
            imovel_codigo: registro.imovel_codigo,
            origem: c.amostra_origem || '',
            destino: c.amostra_destino || '',
            situacao: c.amostra_situacao || '',
          }));
        if (novas.length) await base44.entities.Amostra.bulkCreate(novas);
      }

      await base44.entities.Auditoria.create({
        entidade: 'Visita',
        registro_id: registro.id,
        acao: corrigindo ? 'correcao' : 'finalizacao',
        detalhe: `${registro.imovel_codigo || ''} · ${label(SITUACOES_ACESSO, registro.situacao_acesso)}${
          corrigindo ? ` · justificativa: ${justificativaCorrecao}` : ''
        }`,
      });

      autoSalvar.cancelar();
      navigate(`/imoveis/${registro.imovel_id}`);
    } finally {
      setFinalizando(false);
    }
  };

  if (!visita || !imovel) return <div className="h-64 animate-pulse rounded-2xl bg-secondary" />;

  const bloqueado = finalizando || salvando;

  return (
    <div className="animate-rise space-y-5">
      <Link to={`/imoveis/${imovel.id}`} className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> {imovel.codigo} · {imovel.logradouro || imovel.identificacao_alternativa}
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {statusOriginal && statusOriginal !== 'rascunho' ? 'Correção auditável' : visita.status === 'rascunho' && visita.id ? 'Rascunho salvo' : 'Nova visita'}
          </p>
          <h1 className="page-title mt-1.5">{PASSOS[passo]}</h1>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            Etapa {idx + 1} de {ordem.length} · {label(SITUACOES_ACESSO, visita.situacao_acesso)}
            {dataAlterada ? ` · data original ${fmtData(dataOriginal)}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-medium text-muted-foreground">
            {autoSalvar.estado === 'pendente' && 'Alterações não salvas'}
            {autoSalvar.estado === 'salvando' && 'Salvando rascunho...'}
            {autoSalvar.estado === 'salvo' && 'Rascunho salvo'}
            {autoSalvar.estado === 'erro' && 'Falha ao salvar'}
          </span>
          <button onClick={salvarRascunho} disabled={bloqueado} className={btnSecondary}>
            {salvando && !finalizando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar rascunho
          </button>
        </div>
      </div>

      <div className="flex gap-1">
        {ordem.map((p) => (
          <div
            key={p}
            className={`h-1.5 flex-1 rounded-full transition-colors ${p <= passo ? 'bg-primary' : 'bg-secondary'}`}
          />
        ))}
      </div>

      {passo === 0 && (
        <ResumoHistorico imovelId={imovel.id} visitas={anteriores} retornos={retornosPendentes} />
      )}

      <div className="surface p-4 md:p-5">
        {passo === 0 && <PassoAcesso visita={visita} set={set} dataAlterada={dataAlterada} />}
        {passo === 1 && <PassoAtendimento visita={visita} set={set} />}
        {passo === 2 && (
          <PassoDepositos
            visita={visita}
            set={set}
            depositos={depositos}
            setDepositos={alterarDepositos}
            categorias={config?.categorias || []}
          />
        )}
        {passo === 3 && <PassoProcedimentos procedimentos={procedimentos} setProcedimentos={alterarProcedimentos} />}
        {passo === 4 && <PassoRetorno visita={visita} set={set} />}
        {passo === 5 && (
          <PassoRevisao
            visita={visita}
            imovel={imovel}
            depositos={depositos}
            procedimentos={procedimentos}
            justificativaCorrecao={justificativaCorrecao}
            setJustificativaCorrecao={setJustificativaCorrecao}
            statusOriginal={statusOriginal}
          />
        )}
      </div>

      {erro && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-[12.5px] font-medium text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {erro}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => setPasso(ordem[Math.max(idx - 1, 0)])}
          disabled={idx === 0 || bloqueado}
          className={btnSecondary}
        >
          <ArrowLeft className="h-4 w-4" /> Voltar
        </button>
        {idx === ordem.length - 1 ? (
          <button onClick={finalizar} disabled={bloqueado} className={btnPrimary}>
            {finalizando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {finalizando ? 'Finalizando...' : 'Finalizar visita'}
          </button>
        ) : (
          <button onClick={avancar} disabled={bloqueado} className={btnPrimary}>
            {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Próximo <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        O rascunho é salvo automaticamente enquanto você preenche — se sair da tela, retome pelo histórico do imóvel. Visitas em rascunho não entram nos indicadores. A finalização só ocorre com todas as validações atendidas e fica registrada na auditoria.
      </p>
    </div>
  );
}
