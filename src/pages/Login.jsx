import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogIn, UserPlus, ShieldCheck } from 'lucide-react';
import { login, registrar } from '@/api/base44Client';
import { inputCls, btnPrimary } from '@/lib/ui';
import Field from '@/components/ace/Field';

export default function Login() {
  const [modo, setModo] = useState('entrar'); // 'entrar' | 'criar'
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navegar = useNavigate();
  const local = useLocation();
  const destino = local.state?.de?.pathname || '/';

  const enviar = async (e) => {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      if (modo === 'criar') await registrar({ nome, email, senha });
      else await login({ email, senha });
      navegar(destino, { replace: true });
    } catch (e2) {
      setErro(e2.message || 'Não foi possível concluir.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-5 flex flex-col items-center gap-2 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-[12px] font-bold text-primary-foreground">ACE</div>
          <h1 className="text-[16px] font-bold">Controle de Visitas</h1>
          <p className="text-[12.5px] text-muted-foreground">Entre com sua conta para ver seus próprios registros.</p>
        </div>

        <div className="surface space-y-3.5 p-4 md:p-5">
          <div className="flex rounded-xl bg-secondary p-1">
            <button type="button" onClick={() => setModo('entrar')} className={`flex-1 rounded-lg py-2 text-[12.5px] font-semibold transition-colors ${modo === 'entrar' ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>Entrar</button>
            <button type="button" onClick={() => setModo('criar')} className={`flex-1 rounded-lg py-2 text-[12.5px] font-semibold transition-colors ${modo === 'criar' ? 'bg-card shadow-sm' : 'text-muted-foreground'}`}>Criar conta</button>
          </div>

          <form onSubmit={enviar} className="space-y-3">
            {modo === 'criar' && (
              <Field label="Nome">
                <input className={inputCls} value={nome} onChange={(e) => setNome(e.target.value)} required placeholder="Seu nome" />
              </Field>
            )}
            <Field label="E-mail">
              <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="voce@exemplo.com" autoComplete="username" />
            </Field>
            <Field label="Senha">
              <input type="password" className={inputCls} value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={6} placeholder="••••••" autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} />
            </Field>
            {erro && <p className="text-[12px] font-semibold text-destructive">{erro}</p>}
            <button type="submit" disabled={enviando} className={`${btnPrimary} w-full`}>
              {modo === 'criar' ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
              {enviando ? 'Enviando...' : modo === 'criar' ? 'Criar conta' : 'Entrar'}
            </button>
          </form>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" /> Seus dados ficam isolados: só você vê seus registros.
        </p>
      </div>
    </div>
  );
}
