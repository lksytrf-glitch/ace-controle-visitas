import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Route, Routes, Link, Navigate, useLocation } from 'react-router-dom';
import { iniciar, aoMudarSessao, sessao } from '@/api/base44Client';
import ScrollToTop from '@/components/ScrollToTop';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import Painel from '@/pages/Painel';
import Imoveis from '@/pages/Imoveis';
import ImovelForm from '@/pages/ImovelForm';
import ImovelFicha from '@/pages/ImovelFicha';
import VisitaWizard from '@/pages/VisitaWizard';
import Retornos from '@/pages/Retornos';
import Historico from '@/pages/Historico';
import Ciclos from '@/pages/Ciclos';
import Relatorios from '@/pages/Relatorios';
import Configuracoes from '@/pages/Configuracoes';
import Privacidade from '@/pages/Privacidade';

function NaoEncontrada() {
  return (
    <div className="surface p-8 text-center">
      <p className="text-[15px] font-bold">Página não encontrada</p>
      <Link to="/" className="mt-3 inline-block text-[13px] font-semibold text-primary">Voltar ao painel</Link>
    </div>
  );
}

function RotaProtegida({ children }) {
  const local = useLocation();
  if (!sessao.usuario) return <Navigate to="/login" replace state={{ de: local }} />;
  return children;
}

export default function App() {
  const [pronto, setPronto] = useState(false);
  const [, forcar] = useState(0);

  useEffect(() => {
    const cancelar = aoMudarSessao(() => forcar((n) => n + 1));
    iniciar().finally(() => setPronto(true));
    return cancelar;
  }, []);

  if (!pronto) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-[12px] font-bold text-primary-foreground">ACE</div>
        <div className="h-7 w-7 animate-spin rounded-full border-4 border-secondary border-t-primary" />
        <p className="text-[12px] text-muted-foreground">Carregando...</p>
      </div>
    );
  }

  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/login" element={sessao.usuario ? <Navigate to="/" replace /> : <Login />} />
        <Route element={<RotaProtegida><Layout /></RotaProtegida>}>
          <Route path="/" element={<Painel />} />
          <Route path="/imoveis" element={<Imoveis />} />
          <Route path="/imoveis/novo" element={<ImovelForm />} />
          <Route path="/imoveis/:id" element={<ImovelFicha />} />
          <Route path="/imoveis/:id/editar" element={<ImovelForm />} />
          <Route path="/visitas/nova" element={<VisitaWizard />} />
          <Route path="/visitas/:id" element={<VisitaWizard />} />
          <Route path="/retornos" element={<Retornos />} />
          <Route path="/historico" element={<Historico />} />
          <Route path="/ciclos" element={<Ciclos />} />
          <Route path="/relatorios" element={<Relatorios />} />
          <Route path="/configuracoes" element={<Configuracoes />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Route>
      </Routes>
    </Router>
  );
}
