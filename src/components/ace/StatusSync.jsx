import React, { useEffect, useState } from 'react';
import { Cloud, CloudOff, HardDrive } from 'lucide-react';
import { aoMudarSync, estadoSync } from '@/api/base44Client';

// Indicador de onde os dados estão sendo salvos (substitui o login do Base44).
export default function StatusSync({ compacto = false }) {
  const [s, setS] = useState({ ...estadoSync });
  useEffect(() => aoMudarSync(setS), []);

  let Icone = Cloud;
  let texto = 'Salvo na nuvem';
  let cor = 'text-primary';
  if (!s.online) {
    Icone = HardDrive;
    texto = s.pendentes > 0 ? `Sem conexão · ${s.pendentes} alteração(ões) guardada(s) no aparelho` : 'Sem conexão — salvando neste aparelho';
    cor = 'text-amber-700';
  } else if (s.pendentes > 0) {
    Icone = CloudOff;
    texto = s.erro ? `${s.pendentes} alteração(ões) aguardando envio` : 'Sincronizando...';
    cor = 'text-amber-700';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${cor}`} title={s.erro || texto}>
      <Icone className="h-3.5 w-3.5" />
      {!compacto && texto}
    </span>
  );
}
