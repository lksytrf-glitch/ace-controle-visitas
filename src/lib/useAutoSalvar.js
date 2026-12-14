import { useCallback, useEffect, useRef, useState } from 'react';

// Salva automaticamente após uma pausa na digitação e ao sair da tela.
export default function useAutoSalvar(salvar, { atraso = 2000, bloqueado = false } = {}) {
  const salvarRef = useRef(salvar);
  const bloqueadoRef = useRef(bloqueado);
  const timerRef = useRef(null);
  const pendenteRef = useRef(false);
  const [estado, setEstado] = useState('inativo');

  salvarRef.current = salvar;
  bloqueadoRef.current = bloqueado;

  const executar = useCallback(async function rodar() {
    window.clearTimeout(timerRef.current);
    if (!pendenteRef.current) return;
    if (bloqueadoRef.current) {
      timerRef.current = window.setTimeout(rodar, 800);
      return;
    }
    pendenteRef.current = false;
    setEstado('salvando');
    try {
      await salvarRef.current();
      setEstado('salvo');
    } catch (e) {
      setEstado('erro');
    }
  }, []);

  const alterado = useCallback(() => {
    pendenteRef.current = true;
    setEstado('pendente');
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(executar, atraso);
  }, [atraso, executar]);

  const cancelar = useCallback(() => {
    window.clearTimeout(timerRef.current);
    pendenteRef.current = false;
    setEstado('salvo');
  }, []);

  useEffect(() => {
    const aoEsconder = () => {
      if (document.visibilityState === 'hidden') executar();
    };
    document.addEventListener('visibilitychange', aoEsconder);
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder);
      window.clearTimeout(timerRef.current);
      if (pendenteRef.current) {
        pendenteRef.current = false;
        salvarRef.current({ silencioso: true }).catch(() => {});
      }
    };
  }, [executar]);

  return { estado, alterado, executar, cancelar };
}
