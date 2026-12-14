import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { CATEGORIAS_PADRAO } from '@/lib/ace';

export const CONFIG_PADRAO = {
  id: null,
  nome_agente: '',
  municipio: '',
  uf: '',
  territorio: '',
  sequencia_imovel: 0,
  categorias: CATEGORIAS_PADRAO,
};

export default function useConfig() {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    base44.entities.Configuracao.list('-created_date', 1)
      .then((rows) => setConfig({ ...CONFIG_PADRAO, ...(rows[0] || {}) }))
      .catch(() => setConfig({ ...CONFIG_PADRAO }));
  }, []);

  return { config, setConfig };
}
