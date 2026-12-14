// Mesma lógica de filtro/ordenação usada no servidor (worker/lib/entidades.js e server/rotas/entidades.js),
// duplicada aqui em JS puro para poder filtrar/ordenar a cópia local (offline) do mesmo jeito.
// Se mudar a semântica de consulta no backend, replique a mudança aqui também.

export function casa(dados, consulta = {}) {
  return Object.entries(consulta || {}).every(([campo, cond]) => {
    const v = dados[campo];
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      if ('$in' in cond) return cond.$in.includes(v);
      if ('$ne' in cond) return v !== cond.$ne;
      return true;
    }
    return v === cond;
  });
}

export function ordenar(lista, sort) {
  if (!sort) return lista;
  const desc = sort.startsWith('-');
  const campo = desc ? sort.slice(1) : sort;
  return [...lista].sort((a, b) => {
    const x = a[campo] ?? '';
    const y = b[campo] ?? '';
    const comp = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR', { numeric: true });
    return desc ? -comp : comp;
  });
}
