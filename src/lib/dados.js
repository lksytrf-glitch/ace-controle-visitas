import { isoHoje, diaLocal } from '@/lib/ace';

export const arr = (r) => (Array.isArray(r) ? r : r?.items || []);

export function calcularMetricas({ imoveis = [], elegiveis = [], visitas = [], retornos = [] }) {
  const idsElegiveis = new Set(elegiveis.map((e) => e.imovel_id));
  const inspecionados = new Set();
  let fechadosRecusa = 0;
  let visitasHoje = 0;
  const hoje = isoHoje();

  visitas.forEach((v) => {
    if (v.inspecao_efetiva && idsElegiveis.has(v.imovel_id)) inspecionados.add(v.imovel_id);
    if (['fechado', 'recusa'].includes(v.situacao_acesso)) fechadosRecusa += 1;
    if (diaLocal(v.data_hora_inicio) === hoje) visitasHoje += 1;
  });

  const totalElegiveis = idsElegiveis.size;
  const pendentes = retornos.filter((r) => ['pendente_agendamento', 'programado'].includes(r.status));
  const atrasados = pendentes.filter((r) => r.data_prevista && String(r.data_prevista).slice(0, 10) < hoje);

  return {
    cadastrados: imoveis.length,
    elegiveis: totalElegiveis,
    inspecionados: inspecionados.size,
    naoInspecionados: Math.max(totalElegiveis - inspecionados.size, 0),
    fechadosRecusa,
    visitasHoje,
    pendentes: pendentes.length,
    atrasados: atrasados.length,
    cobertura: totalElegiveis ? Math.round((inspecionados.size / totalElegiveis) * 100) : 0,
    idsInspecionados: inspecionados,
  };
}

export function situacaoNoCiclo(imovelId, idsInspecionados, temVisita) {
  if (idsInspecionados?.has(imovelId)) return 'inspecionado';
  if (temVisita) return 'tentativa';
  return 'pendente';
}
