import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, ClipboardPlus, AlertTriangle, MapPin, LocateFixed } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import useConfig from '@/lib/useConfig';
import { arr } from '@/lib/dados';
import { TIPOS_IMOVEL, chaveEndereco, proximoCodigo } from '@/lib/ace';
import { inputCls, selectCls, btnPrimary, btnSecondary } from '@/lib/ui';
import PageHeader from '@/components/ace/PageHeader';
import Field from '@/components/ace/Field';
import Fotos from '@/components/ace/Fotos';

const vazio = {
  tipo: 'residencia',
  logradouro: '',
  numero: 'S/N',
  bairro: '',
  quadra: '',
  lote: '',
  complemento: '',
  municipio: '',
  uf: '',
  ponto_referencia: '',
  identificacao_alternativa: '',
  responsavel_nome: '',
  latitude: '',
  longitude: '',
  observacoes: '',
  fotos_fachada: [],
  ativo: true,
};

export default function ImovelForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { config } = useConfig();
  const [form, setForm] = useState(vazio);
  const [carregando, setCarregando] = useState(Boolean(id));
  const [salvando, setSalvando] = useState(false);
  const [erros, setErros] = useState({});
  const [duplicados, setDuplicados] = useState([]);
  const [confirmado, setConfirmado] = useState(false);
  const [gps, setGps] = useState({ estado: 'idle', msg: '' });

  const set = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: undefined }));
    setConfirmado(false);
  };

  useEffect(() => {
    if (!id) return;
    base44.entities.Imovel.get(id)
      .then((i) => {
        setForm({
          ...vazio,
          ...i,
          latitude: i.latitude ?? '',
          longitude: i.longitude ?? '',
        });
      })
      .finally(() => setCarregando(false));
  }, [id]);

  useEffect(() => {
    if (!id && config) {
      setForm((f) => ({
        ...f,
        municipio: f.municipio || config.municipio || '',
        uf: f.uf || config.uf || '',
      }));
    }
  }, [config, id]);

  const capturarGPS = () => {
    if (!navigator.geolocation) {
      setGps({ estado: 'erro', msg: 'Este dispositivo não oferece localização por GPS.' });
      return;
    }
    setGps({ estado: 'buscando', msg: 'Obtendo coordenadas...' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set('latitude', pos.coords.latitude.toFixed(6));
        set('longitude', pos.coords.longitude.toFixed(6));
        setGps({ estado: 'ok', msg: `Coordenadas capturadas (precisão de ${Math.round(pos.coords.accuracy)} m).` });
      },
      (err) => {
        setGps({
          estado: 'erro',
          msg: err.code === 1
            ? 'Localização bloqueada nesta janela. Digite as coordenadas (copie do app de mapas do celular).'
            : 'Não foi possível obter a localização. Tente novamente em local aberto.',
        });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const validar = () => {
    const e = {};
    if (!form.tipo) e.tipo = 'Selecione o tipo do imóvel.';
    const temEndereco = form.logradouro.trim() && form.bairro.trim();
    if (!temEndereco && !form.identificacao_alternativa.trim()) {
      e.logradouro = 'Informe logradouro e bairro ou uma identificação alternativa do local.';
    }
    if (form.uf && form.uf.trim().length !== 2) e.uf = 'UF deve ter 2 letras.';
    setErros(e);
    return Object.keys(e).length === 0;
  };

  const salvar = async (irParaVisita) => {
    if (salvando) return;
    if (!validar()) return;
    setSalvando(true);
    try {
      const chave = chaveEndereco(form);
      if (!confirmado) {
        const todos = arr(await base44.entities.Imovel.filter({}, { limit: 500 }));
        const iguais = todos.filter((i) => i.id !== form.id && i.endereco_chave && i.endereco_chave === chave);
        if (iguais.length > 0) {
          setDuplicados(iguais);
          setSalvando(false);
          return;
        }
      }

      const payload = {
        ...form,
        numero: form.numero?.trim() ? form.numero.trim() : 'S/N',
        uf: (form.uf || '').toUpperCase().trim(),
        endereco_chave: chave,
        latitude: form.latitude === '' ? undefined : Number(form.latitude),
        longitude: form.longitude === '' ? undefined : Number(form.longitude),
      };

      let registro = null;
      if (id) {
        registro = await base44.entities.Imovel.update(id, payload);
      } else {
        const sequencia = Number(config?.sequencia_imovel || 0) + 1;
        registro = await base44.entities.Imovel.create({ ...payload, codigo: proximoCodigo(sequencia - 1) });
        if (config?.id) {
          await base44.entities.Configuracao.update(config.id, { sequencia_imovel: sequencia });
        } else {
          await base44.entities.Configuracao.create({
            municipio: form.municipio,
            uf: (form.uf || '').toUpperCase(),
            sequencia_imovel: sequencia,
            categorias: config?.categorias || [],
          });
        }
        const ciclos = arr(await base44.entities.Ciclo.filter({ status: 'ativo' }, { limit: 1 }));
        if (ciclos[0]) {
          await base44.entities.ImovelCiclo.create({
            ciclo_id: ciclos[0].id,
            imovel_id: registro.id,
            codigo_imovel: registro.codigo,
            elegivel: true,
          });
        }
      }

      navigate(irParaVisita ? `/visitas/nova?imovel=${registro.id}` : `/imoveis/${registro.id}`);
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) return <div className="h-64 animate-pulse rounded-2xl bg-secondary" />;

  return (
    <div className="animate-rise space-y-5">
      <Link to={id ? `/imoveis/${id}` : '/imoveis'} className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> voltar
      </Link>

      <PageHeader
        eyebrow={id ? form.codigo : 'Novo cadastro'}
        title={id ? 'Editar imóvel' : 'Cadastrar imóvel'}
        description="A identificação territorial é obrigatória. Nome do responsável é opcional e deve ser limitado ao necessário."
      />

      {duplicados.length > 0 && (
        <div className="surface border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="text-[12.5px] leading-relaxed text-amber-900">
              <p className="font-bold">Endereço semelhante já cadastrado</p>
              <p className="mt-1">
                {duplicados.map((d) => `${d.codigo} — ${d.logradouro || 'sem logradouro'} ${d.numero || ''} ${d.complemento || ''}`).join(' · ')}
              </p>
              <p className="mt-1">Se for uma unidade diferente (ex.: fundos, box), confirme para salvar.</p>
              <button onClick={() => { setConfirmado(true); salvar(false); }} className={`${btnSecondary} mt-3`}>
                Confirmar e salvar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="surface space-y-4 p-4 md:p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Tipo de imóvel" error={erros.tipo}>
            <select value={form.tipo} onChange={(e) => set('tipo', e.target.value)} className={selectCls}>
              {TIPOS_IMOVEL.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Bairro / localidade">
            <input value={form.bairro} onChange={(e) => set('bairro', e.target.value)} className={inputCls} placeholder="Ex.: Centro" />
          </Field>
          <Field label="Logradouro" error={erros.logradouro} className="sm:col-span-2">
            <input value={form.logradouro} onChange={(e) => set('logradouro', e.target.value)} className={inputCls} placeholder="Rua, avenida, travessa..." />
          </Field>
          <Field label="Número" hint="Aceita S/N">
            <input value={form.numero} onChange={(e) => set('numero', e.target.value)} className={inputCls} placeholder="S/N" />
          </Field>
          <Field label="Quadra">
            <input value={form.quadra} onChange={(e) => set('quadra', e.target.value)} className={inputCls} />
          </Field>
          <Field label="Lote">
            <input value={form.lote} onChange={(e) => set('lote', e.target.value)} className={inputCls} />
          </Field>
          <Field label="Complemento">
            <input value={form.complemento} onChange={(e) => set('complemento', e.target.value)} className={inputCls} placeholder="Fundos, box, apartamento..." />
          </Field>
          <Field label="Município">
            <input value={form.municipio} onChange={(e) => set('municipio', e.target.value)} className={inputCls} />
          </Field>
          <Field label="UF" error={erros.uf}>
            <input value={form.uf} maxLength={2} onChange={(e) => set('uf', e.target.value.toUpperCase())} className={inputCls} placeholder="GO" />
          </Field>
          <Field label="Ponto de referência" className="sm:col-span-2">
            <input value={form.ponto_referencia} onChange={(e) => set('ponto_referencia', e.target.value)} className={inputCls} placeholder="Próximo à escola, ao lado do mercado..." />
          </Field>
          <Field
            label="Identificação alternativa"
            hint="Para locais sem endereço formal"
            className="sm:col-span-2"
          >
            <input value={form.identificacao_alternativa} onChange={(e) => set('identificacao_alternativa', e.target.value)} className={inputCls} placeholder="Ex.: terreno atrás da igreja, margem do canal km 3" />
          </Field>
          <Field label="Responsável (opcional)" hint="Somente o necessário">
            <input value={form.responsavel_nome} onChange={(e) => set('responsavel_nome', e.target.value)} className={inputCls} />
          </Field>
          <Field label="Status do cadastro">
            <select value={form.ativo ? '1' : '0'} onChange={(e) => set('ativo', e.target.value === '1')} className={selectCls}>
              <option value="1">Ativo</option>
              <option value="0">Arquivado</option>
            </select>
          </Field>
        </div>

        <div className="rounded-xl border border-dashed border-border p-3">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" /> Coordenadas (opcional)
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <input value={form.latitude} onChange={(e) => set('latitude', e.target.value)} className={inputCls} placeholder="Latitude" inputMode="decimal" />
            <input value={form.longitude} onChange={(e) => set('longitude', e.target.value)} className={inputCls} placeholder="Longitude" inputMode="decimal" />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={capturarGPS} disabled={gps.estado === 'buscando'} className={btnSecondary}>
              <LocateFixed className="h-3.5 w-3.5" />
              {gps.estado === 'buscando' ? 'Obtendo GPS...' : 'Capturar coordenadas pelo GPS'}
            </button>
            {gps.msg && (
              <span
                className={
                  gps.estado === 'erro'
                    ? 'text-[11.5px] font-semibold text-destructive'
                    : 'text-[11.5px] text-muted-foreground'
                }
              >
                {gps.msg}
              </span>
            )}
          </div>
        </div>

        <div>
          <p className="field-label mb-1.5">Foto da frente do imóvel (opcional)</p>
          <Fotos
            fotos={form.fotos_fachada}
            onChange={(v) => set('fotos_fachada', v)}
            max={3}
            rotuloBotao="Fotografar fachada"
          />
          <p className="mt-1 text-[11.5px] text-muted-foreground">Ajuda a reconhecer o imóvel no próximo ciclo. Evite enquadrar pessoas ou placas de veículos.</p>
        </div>

        <Field label="Observações">
          <textarea value={form.observacoes} onChange={(e) => set('observacoes', e.target.value)} rows={3} className={inputCls} />
        </Field>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={() => salvar(false)} disabled={salvando} className={btnPrimary}>
          <Save className="h-4 w-4" /> {salvando ? 'Salvando...' : 'Salvar'}
        </button>
        <button onClick={() => salvar(true)} disabled={salvando} className={btnSecondary}>
          <ClipboardPlus className="h-4 w-4" /> Salvar e visitar
        </button>
        <button onClick={() => navigate(id ? `/imoveis/${id}` : '/imoveis')} className={btnSecondary}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
