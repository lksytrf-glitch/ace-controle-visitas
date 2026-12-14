import React, { useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { QUEM_RECEBEU, ENCAMINHAMENTOS } from '@/lib/ace';
import { inputCls, selectCls, btnSecondary } from '@/lib/ui';
import Field from '@/components/ace/Field';
import FotoEncaminhamento from '@/components/visita/FotoEncaminhamento';

export default function PassoAtendimento({ visita, set }) {
  const [enviando, setEnviando] = useState(false);
  const [erroFoto, setErroFoto] = useState('');

  const enviarFoto = async (evento) => {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;
    setErroFoto('');
    setEnviando(true);
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: arquivo });
      set('encaminhamento_foto', file_uri);
    } catch (e) {
      setErroFoto('Não foi possível enviar a fotografia. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-4">
      <Field label="Quem recebeu a visita">
        <select value={visita.quem_recebeu || ''} onChange={(e) => set('quem_recebeu', e.target.value)} className={selectCls}>
          <option value="">Selecione</option>
          {QUEM_RECEBEU.map((q) => (
            <option key={q.value} value={q.value}>{q.label}</option>
          ))}
        </select>
      </Field>
      <Field label="Nome do contato (opcional)" hint="Registre apenas o necessário">
        <input value={visita.nome_contato || ''} onChange={(e) => set('nome_contato', e.target.value)} className={inputCls} />
      </Field>
      <Field label="Encaminhamento (opcional)" hint="Destino externo para onde o caso foi encaminhado">
        <select value={visita.encaminhamento || ''} onChange={(e) => set('encaminhamento', e.target.value)} className={selectCls}>
          <option value="">Sem encaminhamento</option>
          {ENCAMINHAMENTOS.map((en) => (
            <option key={en.value} value={en.value}>{en.label}</option>
          ))}
        </select>
      </Field>
      {visita.encaminhamento && (
        <>
          <Field label="Complemento do encaminhamento (opcional)" hint="Setor, unidade ou motivo do encaminhamento">
            <input
              value={visita.encaminhamento_detalhe || ''}
              onChange={(e) => set('encaminhamento_detalhe', e.target.value)}
              className={inputCls}
            />
          </Field>
          <div>
            <p className="field-label mb-1.5">Fotografia (opcional)</p>
            {visita.encaminhamento_foto ? (
              <FotoEncaminhamento
                fileUri={visita.encaminhamento_foto}
                onRemover={() => set('encaminhamento_foto', '')}
              />
            ) : (
              <label className={`${btnSecondary} w-full cursor-pointer`}>
                {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                {enviando ? 'Enviando fotografia...' : 'Tirar foto ou anexar imagem'}
                <input type="file" accept="image/*" capture="environment" onChange={enviarFoto} disabled={enviando} className="hidden" />
              </label>
            )}
            {erroFoto && <p className="mt-1 text-[11.5px] font-medium text-destructive">{erroFoto}</p>}
            <p className="mt-1 text-[11.5px] text-muted-foreground">A imagem fica armazenada de forma privada e acompanha o encaminhamento.</p>
          </div>
        </>
      )}
      <Field label="Observações do atendimento">
        <textarea
          value={visita.observacoes_atendimento || ''}
          onChange={(e) => set('observacoes_atendimento', e.target.value)}
          rows={3}
          className={inputCls}
        />
      </Field>
    </div>
  );
}
