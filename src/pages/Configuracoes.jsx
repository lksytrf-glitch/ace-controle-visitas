import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, Plus, Trash2, Download, ShieldCheck, RefreshCw, BarChart3, History, Upload, DatabaseBackup } from 'lucide-react';
import { base44, exportarTudo, importarTudo } from '@/api/base44Client';
import useConfig from '@/lib/useConfig';
import { arr } from '@/lib/dados';
import { TIPOS_IMOVEL, STATUS_RETORNO, PRIORIDADES, label, fmtData, baixarCSV, salvarArquivo, isoHoje } from '@/lib/ace';
import { inputCls, btnPrimary, btnSecondary, btnGhost } from '@/lib/ui';
import PageHeader from '@/components/ace/PageHeader';
import Field from '@/components/ace/Field';
import Modal from '@/components/ace/Modal';
import StatusSync from '@/components/ace/StatusSync';
import GuiaCategoriasDeposito from '@/components/deposito/GuiaCategoriasDeposito';

export default function Configuracoes() {
  const { config, setConfig } = useConfig();
  const [form, setForm] = useState({
    nome_agente: '', matricula: '', telefone: '', ponto_apoio: '', municipio: '', uf: '', territorio: '',
  });
  const [categorias, setCategorias] = useState([]);
  const [msg, setMsg] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [user, setUser] = useState(null);
  const [importacao, setImportacao] = useState(null);
  const [msgBackup, setMsgBackup] = useState('');
  const arquivoRef = useRef(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (!config) return;
    setForm({
      nome_agente: config.nome_agente || '',
      matricula: config.matricula || '',
      telefone: config.telefone || '',
      ponto_apoio: config.ponto_apoio || '',
      municipio: config.municipio || '',
      uf: config.uf || '',
      territorio: config.territorio || '',
    });
    setCategorias(Array.isArray(config.categorias) && config.categorias.length ? config.categorias : []);
  }, [config]);

  const salvar = async () => {
    setSalvando(true);
    try {
      const payload = {
        ...form,
        uf: (form.uf || '').toUpperCase().trim(),
        categorias,
        sequencia_imovel: config?.sequencia_imovel || 0,
      };
      if (config?.id) {
        await base44.entities.Configuracao.update(config.id, payload);
        setConfig({ ...config, ...payload });
      } else {
        const novo = await base44.entities.Configuracao.create(payload);
        setConfig({ ...config, ...payload, ...novo });
      }
      setMsg('Configurações salvas.');
    } finally {
      setSalvando(false);
    }
  };

  const atualizarCategoria = (idx, campo, valor) =>
    setCategorias((cs) => cs.map((c, i) => (i === idx ? { ...c, [campo]: valor } : c)));

  const exportarImoveis = async () => {
    const imoveis = arr(await base44.entities.Imovel.filter({}, { sort: 'codigo', limit: 500 }));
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
        { label: 'Ativo', valor: (i) => (i.ativo ? 'sim' : 'não') },
      ],
      imoveis,
    );
  };

  const exportarRetornos = async () => {
    const retornos = arr(await base44.entities.Retorno.filter({}, { sort: '-created_date', limit: 500 }));
    baixarCSV(
      `retornos_${Date.now()}.csv`,
      [
        { label: 'Código', key: 'imovel_codigo' },
        { label: 'Motivo', key: 'motivo' },
        { label: 'Prioridade', valor: (r) => label(PRIORIDADES, r.prioridade) },
        { label: 'Data prevista', valor: (r) => (r.data_prevista ? fmtData(r.data_prevista) : '') },
        { label: 'Status', valor: (r) => label(STATUS_RETORNO, r.status) },
        { label: 'Justificativa', key: 'justificativa' },
      ],
      retornos,
    );
  };

  const baixarBackup = async () => {
    const ok = await salvarArquivo(`ace_backup_${isoHoje()}.json`, JSON.stringify(exportarTudo(), null, 1), 'application/json');
    setMsgBackup(ok ? 'Backup gerado.' : 'O download foi recusado ou não está disponível aqui.');
  };

  const lerArquivo = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      const dump = JSON.parse(await arquivo.text());
      const contagem = Object.fromEntries(
        ['Imovel', 'Visita', 'Retorno', 'Ciclo'].map((k) => [k, Array.isArray(dump[k]) ? dump[k].length : 0]),
      );
      setImportacao({ dump, contagem, nome: arquivo.name });
    } catch (err) {
      setMsgBackup('Arquivo inválido: use um backup .json gerado pelo app.');
    }
  };

  const confirmarImportacao = async (substituir) => {
    const total = await importarTudo(importacao.dump, { substituir });
    setImportacao(null);
    setMsgBackup(`${total} registro(s) importado(s). Recarregando...`);
    setTimeout(() => window.location.reload(), 900);
  };

  if (!config) return <div className="h-64 animate-pulse rounded-2xl bg-secondary" />;

  return (
    <div className="animate-rise space-y-5">
      <PageHeader
        eyebrow="Ajustes"
        title="Configurações"
        description="Dados do agente, território e categorias de depósito. As categorias e protocolos devem ser validados com a vigilância municipal."
      />

      <div className="surface space-y-4 p-4 md:p-5">
        <h2 className="text-[13px] font-bold">Agente e território</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome do agente">
            <input value={form.nome_agente} onChange={(e) => setForm({ ...form, nome_agente: e.target.value })} className={inputCls} placeholder={user?.nome || ''} />
          </Field>
          <Field label="Território / área">
            <input value={form.territorio} onChange={(e) => setForm({ ...form, territorio: e.target.value })} className={inputCls} placeholder="Ex.: Zona urbana — setor 3" />
          </Field>
          <Field label="Matrícula">
            <input value={form.matricula} onChange={(e) => setForm({ ...form, matricula: e.target.value })} className={inputCls} placeholder="Ex.: 123456-7" />
          </Field>
          <Field label="Telefone">
            <input
              value={form.telefone}
              onChange={(e) => setForm({ ...form, telefone: e.target.value })}
              className={inputCls}
              inputMode="tel"
              placeholder="(00) 00000-0000"
            />
          </Field>
          <Field label="Município">
            <input value={form.municipio} onChange={(e) => setForm({ ...form, municipio: e.target.value })} className={inputCls} />
          </Field>
          <Field label="UF">
            <input value={form.uf} maxLength={2} onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })} className={inputCls} />
          </Field>
          <Field label="Ponto de apoio" className="sm:col-span-2">
            <input value={form.ponto_apoio} onChange={(e) => setForm({ ...form, ponto_apoio: e.target.value })} className={inputCls} placeholder="Ex.: UBS Central — sala da vigilância" />
          </Field>
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11.5px] text-muted-foreground">Conta: {user?.nome || user?.email || '—'}{user?.email && user?.nome ? ` · ${user.email}` : ''}</p>
          <button onClick={() => base44.auth.logout().then(() => window.location.assign('/login'))} className={btnGhost}>Sair</button>
        </div>
      </div>

      <div className="surface space-y-3 p-4 md:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-bold">Categorias de depósito</h2>
          <button onClick={() => setCategorias((cs) => [...cs, { codigo: '', descricao: '' }])} className={btnGhost}>
            <Plus className="h-3.5 w-3.5" /> adicionar
          </button>
        </div>
        {categorias.length === 0 && (
          <p className="text-[12.5px] text-muted-foreground">Nenhuma categoria configurada.</p>
        )}
        <div className="space-y-2">
          {categorias.map((c, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                value={c.codigo}
                onChange={(e) => atualizarCategoria(idx, 'codigo', e.target.value)}
                className={`${inputCls} max-w-[92px]`}
                placeholder="A1"
              />
              <input
                value={c.descricao}
                onChange={(e) => atualizarCategoria(idx, 'descricao', e.target.value)}
                className={inputCls}
                placeholder="Descrição da categoria"
              />
              <button onClick={() => setCategorias((cs) => cs.filter((_, i) => i !== idx))} className={btnGhost}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <GuiaCategoriasDeposito abertoInicial={false} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={salvar} disabled={salvando} className={btnPrimary}>
          <Save className="h-4 w-4" /> {salvando ? 'Salvando...' : 'Salvar configurações'}
        </button>
        {msg && <span className="text-[12px] font-semibold text-primary">{msg}</span>}
      </div>

      <div className="surface space-y-2 p-4">
        <h2 className="text-[13px] font-bold">Exportações</h2>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportarImoveis} className={btnSecondary}>
            <Download className="h-3.5 w-3.5" /> Imóveis CSV
          </button>
          <button onClick={exportarRetornos} className={btnSecondary}>
            <Download className="h-3.5 w-3.5" /> Retornos CSV
          </button>
          <Link to="/relatorios" className={btnSecondary}>
            <BarChart3 className="h-3.5 w-3.5" /> Relatórios
          </Link>
          <Link to="/ciclos" className={btnSecondary}>
            <RefreshCw className="h-3.5 w-3.5" /> Ciclos
          </Link>
          <Link to="/historico" className={btnSecondary}>
            <History className="h-3.5 w-3.5" /> Histórico
          </Link>
        </div>
      </div>

      <div className="surface space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-[13px] font-bold">
            <DatabaseBackup className="h-4 w-4 text-primary" /> Backup e migração
          </h2>
          <StatusSync />
        </div>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          Baixe uma cópia completa dos dados (imóveis, visitas, depósitos, procedimentos, retornos, ciclos e auditoria) ou
          importe um backup — inclusive os dados exportados do app antigo no Base44.
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={baixarBackup} className={btnSecondary}>
            <Download className="h-3.5 w-3.5" /> Baixar backup (.json)
          </button>
          <button onClick={() => arquivoRef.current?.click()} className={btnSecondary}>
            <Upload className="h-3.5 w-3.5" /> Importar backup
          </button>
          <input ref={arquivoRef} type="file" accept="application/json,.json" onChange={lerArquivo} className="hidden" />
        </div>
        {msgBackup && <p className="text-[12px] font-semibold text-primary">{msgBackup}</p>}
      </div>

      <div className="surface space-y-2 p-4">
        <h2 className="flex items-center gap-1.5 text-[13px] font-bold">
          <ShieldCheck className="h-4 w-4 text-primary" /> Privacidade e uso
        </h2>
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          Os registros ficam isolados por conta: cada pessoa que abre o app vê apenas os dados do próprio território.
          Registre somente o necessário sobre moradores, conforme a LGPD. O app não traz dados reais de pessoas ou do município
          e não substitui os instrumentos oficiais de vigilância.
        </p>
        <Link to="/privacidade" className="inline-block text-[12px] font-semibold text-primary">Ver política completa de privacidade e cookies →</Link>
      </div>

      <Modal
        open={Boolean(importacao)}
        onClose={() => setImportacao(null)}
        title="Importar backup?"
        description={importacao ? `${importacao.nome}: ${importacao.contagem.Imovel} imóvel(is), ${importacao.contagem.Visita} visita(s), ${importacao.contagem.Retorno} retorno(s), ${importacao.contagem.Ciclo} ciclo(s).` : ''}
        footer={
          <>
            <button onClick={() => setImportacao(null)} className={btnSecondary}>Cancelar</button>
            <button onClick={() => confirmarImportacao(true)} className={btnSecondary}>Substituir tudo</button>
            <button onClick={() => confirmarImportacao(false)} className={btnPrimary}>Mesclar com os atuais</button>
          </>
        }
      >
        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
          “Mesclar” mantém o que já existe e atualiza registros com o mesmo identificador. “Substituir tudo” apaga os dados atuais antes de importar.
        </p>
      </Modal>
    </div>
  );
}
