import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  Wrench, LayoutDashboard, ClipboardList, Calendar,
  DollarSign, Users, LogOut, Menu, X, ChevronRight
} from 'lucide-react'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'lider', 'responsable', 'contratista'] },
  { to: '/ordenes', icon: ClipboardList, label: 'Órdenes de Trabajo', roles: ['admin', 'lider', 'responsable', 'contratista'] },
  { to: '/preventivos', icon: Calendar, label: 'Preventivos', roles: ['admin', 'lider'] },
  { to: '/costos', icon: DollarSign, label: 'Costos por Hora', roles: ['admin'] },
  { to: '/usuarios', icon: Users, label: 'Usuarios', roles: ['admin'] },
]

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const rolLabel = {
    admin: 'Administrador',
    lider: 'Líder de Mantenimiento',
    responsable: 'Responsable de Área',
    contratista: 'Contratista'
  }

  const userRole = user?.rol?.toLowerCase() || ''
  const visibleItems = navItems.filter(item => item.roles.includes(userRole))

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Sidebar */}
      <aside style={{
        width: collapsed ? '72px' : '240px',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        transition: 'width 0.25s ease',
        position: 'fixed', top: 0, left: 0, height: '100vh',
        zIndex: 100, overflow: 'hidden'
      }}>
        {/* Logo */}
        <div style={{
          padding: collapsed ? '20px 0' : '20px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center',
          gap: '12px', minHeight: '72px',
          justifyContent: collapsed ? 'center' : 'space-between'
        }}>
          {!collapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '36px', height: '36px', borderRadius: '10px',
                background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0
              }}>
                <Wrench size={18} color="#0a0e1a" />
              </div>
              <span style={{ fontFamily: 'Barlow Condensed', fontSize: '18px', fontWeight: 700, letterSpacing: '0.05em' }}>
                MANTEN<span style={{ color: 'var(--accent)' }}>PRO</span>
              </span>
            </div>
          )}
          {collapsed && (
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Wrench size={18} color="#0a0e1a" />
            </div>
          )}
          {!collapsed && (
            <button onClick={() => setCollapsed(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}>
              <X size={18} />
            </button>
          )}
        </div>

        {collapsed && (
          <button onClick={() => setCollapsed(false)} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', padding: '12px 0',
            display: 'flex', justifyContent: 'center'
          }}>
            <Menu size={18} />
          </button>
        )}

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 0', overflowY: 'auto' }}>
          {visibleItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : ''}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center',
                gap: '12px',
                padding: collapsed ? '12px 0' : '11px 20px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
                textDecoration: 'none',
                fontSize: '14px', fontWeight: 500,
                borderLeft: isActive && !collapsed ? '3px solid var(--accent)' : '3px solid transparent',
                background: isActive ? 'var(--accent-glow)' : 'transparent',
                transition: 'all 0.15s',
                marginBottom: '2px'
              })}
            >
              <Icon size={18} style={{ flexShrink: 0 }} />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{
          borderTop: '1px solid var(--border)',
          padding: collapsed ? '16px 0' : '16px 20px'
        }}>
          {!collapsed && (
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.nombre || 'Usuario'}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--accent)', marginTop: '2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {rolLabel[userRole] || userRole}
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            title={collapsed ? 'Cerrar sesión' : ''}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              justifyContent: collapsed ? 'center' : 'flex-start',
              width: '100%', padding: '8px',
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: '8px', cursor: 'pointer',
              color: '#ef4444', fontSize: '13px', fontWeight: 500
            }}
          >
            <LogOut size={15} />
            {!collapsed && 'Cerrar sesión'}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{
        marginLeft: collapsed ? '72px' : '240px',
        flex: 1, transition: 'margin-left 0.25s ease',
        minHeight: '100vh'
      }}>
        {children}
      </main>
    </div>
  )
}
