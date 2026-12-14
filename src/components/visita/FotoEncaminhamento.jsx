import React, { useEffect, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { btnGhost } from '@/lib/ui';

export default function FotoEncaminhamento({ fileUri, onRemover }) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    let ativo = true;
    setUrl('');
    if (!fileUri) return undefined;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 3600 })
      .then((r) => { if (ativo) setUrl(r.signed_url); })
      .catch(() => { if (ativo) setUrl(''); });
    return () => { ativo = false; };
  }, [fileUri]);

  if (!fileUri) return null;

  return (
    <div className="relative overflow-hidden rounded-xl border border-border">
      {url ? (
        <img src={url} alt="Fotografia do encaminhamento" className="max-h-56 w-full object-cover" />
      ) : (
        <div className="flex h-32 items-center justify-center gap-2 text-[12px] text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> abrindo fotografia...
        </div>
      )}
      {onRemover && (
        <button
          type="button"
          onClick={onRemover}
          className={`${btnGhost} absolute right-2 top-2 bg-card/90 backdrop-blur`}
        >
          <Trash2 className="h-3.5 w-3.5" /> remover
        </button>
      )}
    </div>
  );
}
