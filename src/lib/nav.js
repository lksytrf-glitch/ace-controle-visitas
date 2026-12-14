import { LayoutDashboard, Building2, CalendarClock, History, RefreshCw, BarChart3, Settings } from 'lucide-react';

export const navItems = [
  { to: '/', label: 'Painel', icon: LayoutDashboard, mobile: true },
  { to: '/imoveis', label: 'Imóveis', icon: Building2, mobile: true },
  { to: '/retornos', label: 'Retornos', icon: CalendarClock, mobile: true },
  { to: '/historico', label: 'Histórico', icon: History, mobile: false },
  { to: '/ciclos', label: 'Ciclos', icon: RefreshCw, mobile: false },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3, mobile: true },
  { to: '/configuracoes', label: 'Configurações', icon: Settings, mobile: true },
];
