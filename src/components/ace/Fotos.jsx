import React, { useState } from 'react';
import { Camera, ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { btnSecondary } from '@/lib/ui';

// Galeria de fotos: tirar com a câmera ou anexar da galeria, ver ampliada e remover.
// `fotos` é uma lista de endereços (assets da página ou imagens embutidas).
export default function Fotos({ fotos = [], onChange, max = 6, rotuloBotao = 'Tirar foto ou anexar', somenteLeitura = false, compacto = false }) {
  const [enviando, setEnviando] = useState(0);
  const [erro, setErro] = useState('');
  const [aberta, setAberta] = useState(null);
  const lista = Array.isArray(fotos) ? fotos.filter(Boolean) : [];
  const restante = max - lista.length;

  const enviar = async (evento) => {
    const arquivos = [...(evento.target.files || [])].slice(0, Math.max(restante, 0));
    evento.target.value = '';
    if (!arquivos.length) return;
    setErro('');
    setEnviando(arquivos.length);
    const novas = [];
    for (const arquivo of arquivos) {
      try {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: arquivo });
        novas.push(file_uri);
      } catch (e) {
        setErro('Não foi possível enviar uma das fotos. Tente novamente.');
      }
      setEnviando((n) => n - 1);
    }
    if (novas.length) onChange?.([...lista, ...novas]);
  };

  const remover = (idx) => onChange?.(lista.filter((_, i) => i !== idx));

  const tamanho = compacto ? 'h-16 w-16' : 'h-24 w-24 sm:h-28 sm:w-28';

  return (
    <div>
      {(lista.length > 0 || enviando > 0) && (
        <div className="flex flex-wrap gap-2">
          {lista.map((url, idx) => (
            <div key={`${idx}-${url.slice(-24)}`} className={`relative ${tamanho} overflow-hidden rounded-xl border border-border bg-secondary`}>
              <button type="button" onClick={() => setAberta(url)} className="block h-full w-full" aria-label={`Ampliar foto ${idx + 1}`}>
                <img src={url} alt={`Foto ${idx + 1}`} className="h-full w-full object-cover" loading="lazy" />
              </button>
              {!somenteLeitura && (
                <button
                  type="button"
                  onClick={() => remover(idx)}
                  className="absolute right-1 top-1 rounded-lg bg-card/90 p-1 text-muted-foreground shadow-sm backdrop-blur hover:text-destructive"
                  aria-label={`Remover foto ${idx + 1}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          {Array.from({ length: enviando }).map((_, i) => (
            <div key={`env-${i}`} className={`flex ${tamanho} items-center justify-center rounded-xl border border-dashed border-border`}>
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ))}
        </div>
      )}

      {!somenteLeitura && restante > 0 && (
        <div className={`flex flex-wrap gap-2 ${lista.length || enviando ? 'mt-2' : ''}`}>
          <label className={`${btnSecondary} cursor-pointer`}>
            <Camera className="h-4 w-4" /> {rotuloBotao}
            <input type="file" accept="image/*" capture="environment" onChange={enviar} disabled={enviando > 0} className="hidden" />
          </label>
          <label className={`${btnSecondary} cursor-pointer`}>
            <ImagePlus className="h-4 w-4" /> Da galeria
            <input type="file" accept="image/*" multiple onChange={enviar} disabled={enviando > 0} className="hidden" />
          </label>
        </div>
      )}
      {erro && <p className="mt-1 text-[11.5px] font-medium text-destructive">{erro}</p>}

      {aberta && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-3" onClick={() => setAberta(null)}>
          <img src={aberta} alt="Foto ampliada" className="max-h-full max-w-full rounded-xl object-contain" />
          <button
            type="button"
            onClick={() => setAberta(null)}
            className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-black"
            aria-label="Fechar foto"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
