import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { Plus, Search, Edit2, Trash2, X } from 'lucide-react'

const ESTADOS = ['pendiente', 'presupuestado', 'aprobada', 'rechazada', 'ejecutada']
const URGENCIAS = ['Alta', 'Media', 'Baja']
const TIPOS = ['Preventiva', 'Correctiva', 'Otros']
const SECTORES = ['Tambo', 'Recrias', 'Ganaderia', 'Patio de Comidas', 'Viviendas', 'Galpones', 'Otros']

const estadoColor = {
  'pendiente': '#f59e0b', 'presupuestado': '#8b5cf6', 'aprobada': '#3b82f6', 'rechazada': '#ef4444', 'ejecutada': '#22c55e'
}
const urgenciaColor = { 'alta': '#ef4444', 'media': '#f59e0b', 'baja': '#22c55e' }

const inputStyle = {
  width: '100%', padding: '10px 14px',
  background: 'var(--bg-primary)', border: '1px solid var(--border)',
  borderRadius: '8px', color: 'var(--text-primary)', fontSize: '14px', outline: 'none'
}

const labelStyle = {
  display: 'block', fontSize: '11px', fontWeight: 600,
  color: 'var(--text-muted)', marginBottom: '6px',
  textTransform: 'uppercase', letterSpacing: '0.08em'
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
    }}>
      <div style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: '16px', width: '100%', maxWidth: '680px',
        maxHeight: '90vh', overflow: 'auto',
        boxShadow: '0 32px 64px rgba(0,0,0,0.5)'
      }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>
        <div style={{ padding: '24px' }}>{children}</div>
      </div>
    </div>
  )
}

// Genera el próximo número de OT automáticamente
async function generarNumeroOT() {
  const anio = new Date().getFullYear().toString().slice(-2) // "26"
  const prefijo = `OT-${anio}-`

  const { data } = await supabase
    .from('ordenes')
    .select('numero')
    .ilike('numero', `${prefijo}%`)
    .order('numero', { ascending: false })
    .limit(1)

  if (!data || data.length === 0) return `${prefijo}001`

  const ultimo = data[0].numero
  const ultimoNum = parseInt(ultimo.replace(prefijo, '')) || 0
  const siguiente = (ultimoNum + 1).toString().padStart(3, '0')
  return `${prefijo}${siguiente}`
}

const emptyForm = {
  numero: '', tipo: '', urgencia: '', descripcion: '', sector: '',
  estado: 'pendiente', usuario_nombre: '',
  fecha_solicitud: new Date().toISOString().split('T')[0],
  hs_lider_est: '', hs_personal_est: '',
  hs_lider_real: '', hs_personal_real: '',
  costo_estimado: '', costo_real: '',
  fecha_ejecucion: '', observaciones: ''
}

export default function Ordenes() {
  const { user } = useAuth()
  const [ordenes, setOrdenes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterEstado, setFilterEstado] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [costoHora, setCostoHora] = useState(null) // { costo_lider, costo_personal }

  const userRole = user?.rol?.toLowerCase()
  const canDelete = userRole === 'admin' || userRole === 'lider'
  const isNuevaOrden = !editing

  useEffect(() => { fetchOrdenes(); fetchCostoHora() }, [])

  const fetchOrdenes = async () => {
    setLoading(true)
    let query = supabase.from('ordenes').select('*').order('created_at', { ascending: false })
    if (userRole === 'responsable') query = query.eq('sector', user.sector)
    const { data, error } = await query
    setOrdenes(data || [])
    setLoading(false)
  }

  // Trae el costo hora más reciente
  const fetchCostoHora = async () => {
    const { data } = await supabase
      .from('costos_hora')
      .select('costo_lider, costo_personal')
      .order('anio', { ascending: false })
      .order('mes', { ascending: false })
      .limit(1)
    if (data && data.length > 0) setCostoHora(data[0])
  }

  // Calcula costo estimado automáticamente
  const calcularCostoEstimado = (newForm) => {
    if (!costoHora) return newForm
    const hsLider = parseFloat(newForm.hs_lider_est) || 0
    const hsPersonal = parseFloat(newForm.hs_personal_est) || 0
    const costo = (hsLider * (costoHora.costo_lider || 0)) + (hsPersonal * (costoHora.costo_personal || 0))
    return { ...newForm, costo_estimado: costo > 0 ? costo.toFixed(2) : '' }
  }

  // Calcula costo real automáticamente
  const calcularCostoReal = (newForm) => {
    if (!costoHora) return newForm
    const hsLider = parseFloat(newForm.hs_lider_real) || 0
    const hsPersonal = parseFloat(newForm.hs_personal_real) || 0
    const costo = (hsLider * (costoHora.costo_lider || 0)) + (hsPersonal * (costoHora.costo_personal || 0))
    return { ...newForm, costo_real: costo > 0 ? costo.toFixed(2) : '' }
  }

  const handleFormChange = (key, value) => {
    let newForm = { ...form, [key]: value }
    if (key === 'hs_lider_est' || key === 'hs_personal_est') newForm = calcularCostoEstimado(newForm)
    if (key === 'hs_lider_real' || key === 'hs_personal_real') newForm = calcularCostoReal(newForm)
    setForm(newForm)
  }

  const openNew = async () => {
    setEditing(null)
    const numero = await generarNumeroOT()
    setForm({
      ...emptyForm,
      numero,
      sector: user.sector || '',
      usuario_nombre: user.nombre || ''
    })
    setShowModal(true)
  }

  const openEdit = (o) => {
    setEditing(o)
    setForm({ ...o })
    setShowModal(true)
  }

  const handleSave = async () => {
    setSaving(true)

    // Convertir todos los strings vacíos a null
    const payload = {}
    Object.keys(form).forEach(k => {
      payload[k] = form[k] === '' ? null : form[k]
    })

    delete payload.id
    delete payload.created_at

    if (editing) {
      const { error } = await supabase.from('ordenes').update(payload).eq('id', editing.id)
      if (error) { alert('Error al guardar: ' + error.message); setSaving(false); return }
    } else {
      payload.usuario_id = user.id
      const { error } = await supabase.from('ordenes').insert([payload])
      if (error) { alert('Error al guardar: ' + error.message); setSaving(false); return }
    }
    setShowModal(false)
    fetchOrdenes()
    setSaving(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta orden?')) return
    await supabase.from('ordenes').delete().eq('id', id)
    fetchOrdenes()
  }

  const filtered = ordenes.filter(o => {
    const matchSearch = !search ||
      o.numero?.toLowerCase().includes(search.toLowerCase()) ||
      o.descripcion?.toLowerCase().includes(search.toLowerCase()) ||
      o.sector?.toLowerCase().includes(search.toLowerCase())
    const matchEstado = !filterEstado || o.estado?.toLowerCase() === filterEstado.toLowerCase()
    return matchSearch && matchEstado
  })

  const field = (key, label, type = 'text', opts = null, readOnly = false) => (
    <div>
      <label style={labelStyle}>{label}</label>
      {opts ? (
        <select value={form[key] || ''} onChange={e => handleFormChange(key, e.target.value)}
          style={{ ...inputStyle, cursor: 'pointer' }} disabled={readOnly}>
          <option value="">Seleccionar...</option>
          {opts.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : (
        <input
          type={type}
          value={form[key] || ''}
          onChange={e => handleFormChange(key, e.target.value)}
          style={{ ...inputStyle, ...(readOnly ? { background: 'var(--bg-secondary)', color: 'var(--text-muted)', cursor: 'not-allowed' } : {}) }}
          readOnly={readOnly}
        />
      )}
    </div>
  )

  return (
    <div style={{ padding: '32px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 700 }}>Órdenes de Trabajo</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>{filtered.length} órdenes</p>
        </div>
        <button onClick={openNew} style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '10px 20px', background: 'var(--accent)', color: '#0a0e1a',
          border: 'none', borderRadius: '8px', cursor: 'pointer',
          fontSize: '14px', fontWeight: 700, fontFamily: 'Barlow Condensed, sans-serif',
          textTransform: 'uppercase', letterSpacing: '0.05em'
        }}>
          <Plus size={16} /> Nueva Orden
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por número, descripción, sector..."
            style={{ ...inputStyle, paddingLeft: '36px', background: 'var(--bg-card)' }} />
        </div>
        <select value={filterEstado} onChange={e => setFilterEstado(e.target.value)}
          style={{ ...inputStyle, width: 'auto', minWidth: '160px', background: 'var(--bg-card)', cursor: 'pointer' }}>
          <option value="">Todos los estados</option>
          {ESTADOS.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
                {['N° Orden', 'Tipo', 'Sector', 'Urgencia', 'Estado', 'Fecha Solicitud', 'Acciones'].map(h => (
                  <th key={h} style={{ padding: '12px 20px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No hay órdenes</td></tr>
              ) : filtered.map(o => (
                <tr key={o.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '14px 20px', fontWeight: 700, color: 'var(--accent)', fontSize: '14px' }}>{o.numero}</td>
                  <td style={{ padding: '14px 20px', fontSize: '14px' }}>{o.tipo}</td>
                  <td style={{ padding: '14px 20px', fontSize: '14px', color: 'var(--text-secondary)' }}>{o.sector}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <span style={{
                      fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px',
                      background: `${urgenciaColor[o.urgencia?.toLowerCase()] || '#475569'}20`,
                      color: urgenciaColor[o.urgencia?.toLowerCase()] || '#94a3b8',
                      textTransform: 'uppercase', letterSpacing: '0.05em'
                    }}>{o.urgencia}</span>
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <span style={{
                      fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '20px',
                      background: `${estadoColor[o.estado?.toLowerCase()] || '#475569'}20`,
                      color: estadoColor[o.estado?.toLowerCase()] || '#94a3b8',
                      textTransform: 'uppercase', letterSpacing: '0.05em'
                    }}>{o.estado}</span>
                  </td>
                  <td style={{ padding: '14px 20px', fontSize: '13px', color: 'var(--text-muted)' }}>{o.fecha_solicitud}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => openEdit(o)} style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '6px', padding: '6px', cursor: 'pointer', color: '#3b82f6' }}>
                        <Edit2 size={13} />
                      </button>
                      {canDelete && (
                        <button onClick={() => handleDelete(o.id)} style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', padding: '6px', cursor: 'pointer', color: '#ef4444' }}>
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <Modal title={editing ? `Editar Orden ${editing.numero}` : 'Nueva Orden de Trabajo'} onClose={() => setShowModal(false)}>

          {/* Número (solo lectura, generado automáticamente) */}
          <div style={{ marginBottom: '16px', padding: '12px 16px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>N° de Orden</span>
            <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent)', fontFamily: 'Barlow Condensed, sans-serif' }}>{form.numero}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {field('tipo', 'Tipo', 'text', TIPOS)}
            {field('urgencia', 'Urgencia', 'text', URGENCIAS)}
            {field('estado', 'Estado', 'text', ESTADOS)}
            {field('sector', 'Sector', 'text', SECTORES)}
            {field('usuario_nombre', 'Solicitante')}
            {field('fecha_solicitud', 'Fecha Solicitud', 'date')}
          </div>

          <div style={{ marginTop: '16px' }}>
            <label style={labelStyle}>Descripción</label>
            <textarea value={form.descripcion || ''} onChange={e => handleFormChange('descripcion', e.target.value)}
              rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
          </div>

          {/* Horas y costos — solo visible al editar (lo completa el contratista) */}
          {editing && (
            <div style={{ marginTop: '16px', padding: '16px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Ejecución (completa el contratista)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {field('fecha_ejecucion', 'Fecha Ejecución', 'date')}
                {field('hs_lider_est', 'Hs Líder Est.', 'number')}
                {field('hs_personal_est', 'Hs Personal Est.', 'number')}
                {field('hs_lider_real', 'Hs Líder Real', 'number')}
                {field('hs_personal_real', 'Hs Personal Real', 'number')}
              </div>
              {form.costo_estimado && (
                <div style={{ marginTop: '12px', padding: '10px 14px', background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Costo Estimado</span>
                  <span style={{ fontSize: '18px', fontWeight: 700, color: '#22c55e', fontFamily: 'Barlow Condensed, sans-serif' }}>
                    ${Number(form.costo_estimado).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}
              {form.costo_real && (
                <div style={{ marginTop: '12px', padding: '10px 14px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Costo Real</span>
                  <span style={{ fontSize: '18px', fontWeight: 700, color: '#3b82f6', fontFamily: 'Barlow Condensed, sans-serif' }}>
                    ${Number(form.costo_real).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}
            </div>
          )}

          <div style={{ marginTop: '16px' }}>
            <label style={labelStyle}>Observaciones</label>
            <textarea value={form.observaciones || ''} onChange={e => handleFormChange('observaciones', e.target.value)}
              rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button onClick={() => setShowModal(false)} style={{ padding: '10px 20px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '14px' }}>
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving} style={{ padding: '10px 24px', background: 'var(--accent)', color: '#0a0e1a', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 700, fontFamily: 'Barlow Condensed, sans-serif', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {saving ? 'Guardando...' : 'Guardar Orden'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
