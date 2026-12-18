import { Link, NavLink } from 'react-router-dom'
import { CalendarDays, ChefHat, ClipboardList, House, Leaf, Package, Plus, Settings2 } from 'lucide-react'
import type { ReactNode } from 'react'

const navigation = [
  { to: '/', label: 'Início', icon: House, end: true },
  { to: '/planejamento', label: 'Semana', icon: CalendarDays },
  { to: '/receitas', label: 'Receitas', icon: ChefHat },
  { to: '/compras', label: 'Compras', icon: ClipboardList },
  { to: '/despensa', label: 'Despensa', icon: Package }
]

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-frame">
      <a className="skip-link" href="#conteudo-principal">Ir para o conteúdo</a>
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="Prato da Semana, início">
          <span className="brand-mark"><Leaf size={21} strokeWidth={1.8} /></span>
          <span className="brand-name">prato<span>da semana</span></span>
        </Link>
        <div className="sidebar-caption">SEU ESPAÇO</div>
        <nav className="side-nav" aria-label="Navegação principal">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} title={label} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="offline-pill"><span className="status-dot" /> Seus dados ficam neste dispositivo</div>
          <NavLink to="/configuracoes" className={({ isActive }) => `nav-link settings-link${isActive ? ' active' : ''}`}><Settings2 size={19} strokeWidth={1.8} /><span>Configurações</span></NavLink>
          <div className="sidebar-note">Um passo de cada vez.<br /><strong>Comida boa começa no plano.</strong></div>
        </div>
      </aside>
      <main className="main-area" id="conteudo-principal" tabIndex={-1}>
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Leaf size={18} /></span><span>prato da semana</span></div>
          <div className="topbar-right"><NavLink to="/configuracoes" className="topbar-settings" aria-label="Configurações"><Settings2 size={18} /></NavLink><span className="today-label">SEU CANTINHO, NO SEU RITMO</span></div>
        </header>
        <div className="page-content">{children}</div>
      </main>
      <nav className="mobile-nav" aria-label="Navegação inferior">
        {navigation.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}><Icon size={20} strokeWidth={1.8} /><span>{label}</span></NavLink>)}
      </nav>
      <Link className="mobile-add" to="/receitas/nova" aria-label="Adicionar receita"><Plus size={24} /></Link>
    </div>
  )
}
