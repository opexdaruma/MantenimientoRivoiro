import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { ClipboardList, Clock, CheckCircle, AlertTriangle, Calendar } from 'lucide-react'

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: '12px', padding: '24px',
      display: 'flex', flexDirection: 'column', gap: '12px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
        <div style={{
          width: '38px', height: '38px', borderRadius: '10px',
          background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <Icon size={18} color={color} />
        </div>
      </div>
      <div style={{ fontSize: '36px', fontFamily: 'Barlow Condensed', fontWeight: 700, color: 'var(--text-primary)' }}>{value}</div>
      {sub && <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{sub}</div>}
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState({ total: 0, pendientes: 0, enProceso: 0, completadas: 0, preventivos: 0 })
  const [recentOrdenes, setRecentOrdenes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    const userRole = user?.rol?.toLowerCase()
    let query = supabase.from('ordenes').select('estado, tipo, urgencia, numero, sector, fecha_solicitud', { count: 'exact' })
    if (userRole === 'responsable') query = query.eq('sector', user.sector)

    const { data: ordenes } = await query
    const { data: prev } = await supabase.from('historial_preventivos').select('id', { count: 'exact' })

    if (ordenes) {
      setStats({
        total: ordenes.length,
        pendientes: ordenes.filter(o => o.estado?.toLowerCase() === 'pendiente').length,
        enProceso: ordenes.filter(o => o.estado?.toLowerCase() === 'en proceso').length,
        completadas: ordenes.filter(o => o.estado?.toLowerCase() === 'completada').length,
        preventivos: prev?.length || 0
      })
      setRecentOrdenes(ordenes.slice(-5).reverse())
    }
    setLoading(false)
  }

  const estadoColor = {
    'pendiente': '#f59e0b',
    'en proceso': '#3b82f6',
    'completada': '#22c55e',
    'cancelada': '#ef4444'
  }

  const urgenciaColor = { 'alta': '#ef4444', 'media': '#f59e0b', 'baja': '#22c55e' }

  return (
    <div style={{ padding: '32px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 700, color: 'var(--text-primary)' }}>
          Dashboard
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
          Bienvenido, <span style={{ color: 'var(--accent)' }}>{user?.nombre}</span>
          {user?.sector && ` · Sector: ${user.sector}`}
        </p>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-muted)' }}>Cargando...</div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
            <StatCard icon={ClipboardList} label="Total Órdenes" value={stats.total} color="#3b82f6" />
            <StatCard icon={AlertTriangle} label="Pendientes" value={stats.pendientes} color="#f59e0b" />
            <StatCard icon={Clock} label="En Proceso" value={stats.enProceso} color="#8b5cf6" />
            <StatCard icon={CheckCircle} label="Completadas" value={stats.completadas} color="#22c55e" />
            <StatCard icon={Calendar} label="Preventivos" value={stats.preventivos} color="#06b6d4" />
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Últimas Órdenes</h3>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Número', 'Tipo', 'Sector', 'Urgencia', 'Estado', 'Fecha'].map(h => (
                      <th key={h} style={{ padding: '12px 24px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recentOrdenes.map((o, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '14px 24px', fontSize: '14px', fontWeight: 600, color: 'var(--accent)' }}>{o.numero}</td>
                      <td style={{ padding: '14px 24px', fontSize: '14px' }}>{o.tipo}</td>
                      <td style={{ padding: '14px 24px', fontSize: '14px', color: 'var(--text-secondary)' }}>{o.sector}</td>
                      <td style={{ padding: '14px 24px' }}>
                        <span style={{
                          fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px',
                          background: `${urgenciaColor[o.urgencia?.toLowerCase()] || '#475569'}20`,
                          color: urgenciaColor[o.urgencia?.toLowerCase()] || '#94a3b8',
                          textTransform: 'uppercase', letterSpacing: '0.05em'
                        }}>{o.urgencia}</span>
                      </td>
                      <td style={{ padding: '14px 24px' }}>
                        <span style={{
                          fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px',
                          background: `${estadoColor[o.estado?.toLowerCase()] || '#475569'}20`,
                          color: estadoColor[o.estado?.toLowerCase()] || '#94a3b8',
                          textTransform: 'uppercase', letterSpacing: '0.05em'
                        }}>{o.estado}</span>
                      </td>
                      <td style={{ padding: '14px 24px', fontSize: '13px', color: 'var(--text-muted)' }}>{o.fecha_solicitud}</td>
                    </tr>
                  ))}
                  {recentOrdenes.length === 0 && (
                    <tr><td colSpan={6} style={{ padding: '32px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>No hay órdenes registradas</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
