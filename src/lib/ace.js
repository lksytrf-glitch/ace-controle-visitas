export const TIPOS_IMOVEL = [
  { value: 'residencia', label: 'Residência' },
  { value: 'comercio', label: 'Comércio' },
  { value: 'terreno_baldio', label: 'Terreno baldio' },
  { value: 'desocupado', label: 'Desocupado' },
  { value: 'ponto_estrategico', label: 'Ponto estratégico' },
  { value: 'especial', label: 'Especial' },
  { value: 'outros', label: 'Outros' },
];

export const SITUACOES_ACESSO = [
  { value: 'acesso_permitido', label: 'Acesso permitido', inspeciona: true },
  { value: 'fechado', label: 'Imóvel fechado', inspeciona: false },
  { value: 'recusa', label: 'Recusa de atendimento', inspeciona: false },
  { value: 'desocupado', label: 'Desocupado sem inspeção', inspeciona: false },
  { value: 'acesso_parcial', label: 'Acesso parcial', inspeciona: true },
  { value: 'outro', label: 'Outro impedimento', inspeciona: false },
];

export const QUEM_RECEBEU = [
  { value: 'morador', label: 'Morador' },
  { value: 'proprietario', label: 'Proprietário' },
  { value: 'funcionario', label: 'Funcionário' },
  { value: 'responsavel', label: 'Responsável' },
  { value: 'outra_pessoa', label: 'Outra pessoa' },
  { value: 'nao_identificado', label: 'Não identificado' },
  { value: 'nao_se_aplica', label: 'Não se aplica' },
];

export const RESULTADOS = [
  { value: 'sem_indicios', label: 'Sem indícios' },
  { value: 'suspeito', label: 'Suspeito (sem presunção laboratorial)' },
  { value: 'amostra_coletada', label: 'Amostra coletada' },
  { value: 'nao_avaliado', label: 'Não avaliado' },
];

export const CONDICOES = [
  { value: 'bom', label: 'Bom' },
  { value: 'regular', label: 'Regular' },
  { value: 'ruim', label: 'Ruim' },
  { value: 'nao_avaliado', label: 'Não avaliado' },
];

export const PRIORIDADES = [
  { value: 'baixa', label: 'Baixa' },
  { value: 'normal', label: 'Normal' },
  { value: 'alta', label: 'Alta' },
];

export const STATUS_RETORNO = [
  { value: 'pendente_agendamento', label: 'Pendente de agendamento' },
  { value: 'programado', label: 'Programado' },
  { value: 'concluido', label: 'Concluído' },
  { value: 'cancelado', label: 'Cancelado' },
];

export const STATUS_CICLO = [
  { value: 'planejado', label: 'Planejado' },
  { value: 'ativo', label: 'Ativo' },
  { value: 'encerrado', label: 'Encerrado' },
];

export const TIPOS_PROCEDIMENTO = [
  { value: 'orientacao', label: 'Orientação' },
  { value: 'inspecao', label: 'Inspeção' },
  { value: 'eliminacao', label: 'Eliminação de depósito' },
  { value: 'vedacao', label: 'Vedação' },
  { value: 'tratamento', label: 'Tratamento' },
  { value: 'coleta', label: 'Coleta de amostra' },
  { value: 'encaminhamento', label: 'Encaminhamento' },
  { value: 'outro', label: 'Outro' },
];

export const ENCAMINHAMENTOS = [
  { value: 'vigilancia_sanitaria', label: 'Vigilância Sanitária' },
  { value: 'vigilancia_epidemiologica', label: 'Vigilância Epidemiológica' },
  { value: 'atencao_basica', label: 'UBS / Atenção Básica' },
  { value: 'caps', label: 'CAPS / Saúde Mental' },
  { value: 'conselho_tutelar', label: 'Conselho Tutelar' },
  { value: 'defesa_civil', label: 'Defesa Civil' },
  { value: 'assistencia_social', label: 'CRAS / Assistência Social' },
  { value: 'fiscalizacao_posturas', label: 'Fiscalização de Posturas' },
  { value: 'cata_treco', label: 'Cata-treco' },
  { value: 'outro', label: 'Outro destino' },
];

export const MOTIVOS_RETORNO = [
  'Imóvel fechado',
  'Recusa de atendimento',
  'Acesso parcial',
  'Tratamento / vistoria complementar',
  'Coleta de amostra',
  'Pendência de vedação',
  'Outro',
];

export const CATEGORIAS_PADRAO = [
  { codigo: 'A1', descricao: 'Reservatório elevado com água' },
  { codigo: 'A2', descricao: 'Reservatório ao nível do solo' },
  { codigo: 'B', descricao: 'Depósito móvel' },
  { codigo: 'C', descricao: 'Depósito fixo' },
  { codigo: 'D1', descricao: 'Objeto descartável com água' },
  { codigo: 'D2', descricao: 'Entulho e resíduos' },
  { codigo: 'E', descricao: 'Depósito natural' },
];

export const label = (lista, valor) => lista.find((i) => i.value === valor)?.label || '—';

export const inspecionaSituacao = (situacao) =>
  SITUACOES_ACESSO.find((s) => s.value === situacao)?.inspeciona ?? false;

export function normalizar(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function chaveEndereco(imovel) {
  return [imovel.logradouro, imovel.numero, imovel.complemento, imovel.bairro]
    .map(normalizar)
    .join('|');
}

export function fmtData(valor) {
  if (!valor) return '—';
  const s = String(valor).slice(0, 10);
  const [ano, mes, dia] = s.split('-');
  if (!ano || !mes || !dia) return '—';
  return `${dia}/${mes}/${ano}`;
}

export function fmtDataHora(valor) {
  if (!valor) return '—';
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
}

export function diaLocal(valor) {
  if (!valor) return '';
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return String(valor).slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isoHoje() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function retornoAtrasado(retorno) {
  if (!retorno.data_prevista) return false;
  if (['concluido', 'cancelado'].includes(retorno.status)) return false;
  return String(retorno.data_prevista).slice(0, 10) < isoHoje();
}

export function paraInputLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function deInputLocal(valor) {
  if (!valor) return new Date().toISOString();
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function proximoCodigo(sequencia = 0) {
  return `IMV-${String(Number(sequencia || 0) + 1).padStart(4, '0')}`;
}

// Salva um arquivo gerado. Dentro do Claude usa a capacidade "downloads";
// fora dele, o download comum do navegador.
export async function salvarArquivo(nomeArquivo, conteudo, tipo = 'text/plain;charset=utf-8') {
  try {
    const d = await window.claude?.use?.('downloads');
    if (d) {
      await d.save({ filename: nomeArquivo, data: conteudo });
      return true;
    }
  } catch (e) {
    return false;
  }
  try {
    const blob = new Blob([conteudo], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivo;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch (e) {
    return false;
  }
}

export function baixarCSV(nomeArquivo, colunas, registros) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const linhas = [colunas.map((c) => esc(c.label)).join(';')];
  registros.forEach((r) => {
    linhas.push(colunas.map((c) => esc(typeof c.valor === 'function' ? c.valor(r) : r[c.key])).join(';'));
  });
  return salvarArquivo(nomeArquivo, '﻿' + linhas.join('\r\n'), 'text/csv;charset=utf-8;');
}
