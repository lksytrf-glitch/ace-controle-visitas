import React from 'react';
import {
  SITUACOES_ACESSO, QUEM_RECEBEU, RESULTADOS, PRIORIDADES, TIPOS_PROCEDIMENTO, ENCAMINHAMENTOS, label,
  fmtData,
} from '@/lib/ace';
import { inputCls } from '@/lib/ui';
import Field from '@/components/ace/Field';
import FotoEncaminhamento from '@/components/visita/FotoEncaminhamento';
import Fotos from '@/components/ace/Fotos';

function Bloco({ titulo, children }) {
  return (
    <div className="rounded-xl border border-border p-3.5">
      <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">{titulo}</p>
      <div className="mt-1.5 space-y-1 text-[12.5px] leading-relaxed">{children}</div>
    </div>
  );
}

export default function PassoRevisao({
  visita, imovel, depositos, procedimentos, justificativaCorrecao, setJustificativaCorrecao, statusOriginal,
}) {
  const inspeciona = ['acesso_permitido', 'acesso_parcial'].includes(visita.situacao_acesso);

  return (
    <div className="space-y-3">
      <Bloco titulo="Imóvel">
        <p className="font-semibold">{imovel?.codigo} · {imovel?.logradouro || imovel?.identificacao_alternativa} {imovel?.numero || ''}</p>
        <p className="text-muted-foreground">{imovel?.bairro}</p>
      </Bloco>

      <Bloco titulo="Acesso e atendimento">
        <p>{label(SITUACOES_ACESSO, visita.situacao_acesso)}</p>
        <p className="text-muted-foreground">Recebido por: {label(QUEM_RECEBEU, visita.quem_recebeu)}</p>
        <p className="text-muted-foreground">{inspeciona ? 'Conta como imóvel inspecionado' : 'Não conta como inspeção efetiva'}</p>
        <p className="text-muted-foreground">
          Encaminhamento: {label(ENCAMINHAMENTOS, visita.encaminhamento)}
          {visita.encaminhamento_detalhe ? ` — ${visita.encaminhamento_detalhe}` : ''}
        </p>
        {visita.encaminhamento_foto && (
          <div className="pt-1">
            <FotoEncaminhamento fileUri={visita.encaminhamento_foto} />
          </div>
        )}
      </Bloco>

      {inspeciona && (
        <Bloco titulo="Inspeção de depósitos">
          <p>Resultado: {label(RESULTADOS, visita.resultado)}</p>
          {depositos.length === 0 && <p className="text-muted-foreground">Nenhum depósito registrado.</p>}
          {depositos.map((d, i) => (
            <div key={i}>
              <p className="text-muted-foreground">
                {d.categoria} — {d.descricao || 'sem descrição'}: {d.qtd_inspecionada || 0} inspecionados, {d.qtd_com_agua || 0} com água, {d.qtd_suspeita || 0} suspeitos
                {d.fotos?.length ? ` · ${d.fotos.length} foto(s)` : ''}
              </p>
              {d.fotos?.length > 0 && <div className="mt-1"><Fotos fotos={d.fotos} somenteLeitura compacto /></div>}
            </div>
          ))}
        </Bloco>
      )}

      <Bloco titulo="Procedimentos">
        {procedimentos.length === 0 && <p className="text-muted-foreground">Nenhum procedimento registrado.</p>}
        {procedimentos.map((p, i) => (
          <p key={i} className="text-muted-foreground">
            {label(TIPOS_PROCEDIMENTO, p.tipo)}
            {p.tipo === 'coleta' && p.amostra_identificacao ? ` — amostra ${p.amostra_identificacao}` : ''}
            {p.tipo === 'tratamento' && p.produto ? ` — ${p.produto}` : ''}
          </p>
        ))}
      </Bloco>

      <Bloco titulo="Retorno">
        {visita.retorno_necessario ? (
          <>
            <p>{visita.motivo_retorno}</p>
            <p className="text-muted-foreground">
              Prioridade {label(PRIORIDADES, visita.prioridade_retorno)} · {visita.data_retorno ? fmtData(visita.data_retorno) : 'pendente de agendamento'}
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">Sem retorno previsto.</p>
        )}
      </Bloco>

      {statusOriginal && statusOriginal !== 'rascunho' && (
        <Field label="Justificativa da correção" hint="Obrigatória — a visita já finalizada será marcada como corrigida">
          <textarea value={justificativaCorrecao} onChange={(e) => setJustificativaCorrecao(e.target.value)} rows={2} className={inputCls} />
        </Field>
      )}
    </div>
  );
}
