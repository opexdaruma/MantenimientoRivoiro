import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Plus, Search, Edit2, Trash2, X, Calendar, Clock, Wrench } from 'lucide-react'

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
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', width: '100%', maxWidth: '600px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
        </div>
        <div style={{ padding: '24px' }}>{children}</div>
      </div>
    </div>
  )
}

const emptyForm = {
  nivel: '',
  tipo: '',
  sector: '',
  detalle: '',
  frecuencia_me: '',
  hs_lider: '',
  hs_hombre: '',
  ultimo_mto: '',
  proximo_mto: ''
}

function nivelColor(nivel) {
  if (!nivel) return 'var(--text-muted)'
  const n = nivel.toLowerCase()
  if (n === 'revisión' || n === 'revision') return '#3b82f6'
  if (n === 'mantenimiento') return '#f59e0b'
  if (n === 'crítico' || n === 'critico') return '#ef4444'
  return 'var(--accent)'
}

function proximoStatus(proximo_mto) {
  if (!proximo_mto) return null
  const hoy = new Date()
  const proximo = new Date(proximo_mto)
  const diff = Math.ceil((proximo - hoy) / (1000 * 60 * 60 * 24))
  if (diff < 0) return { label: 'Vencido', color: '#ef4444', bg: 'rgba(239,68,68,0.15)' }
  if (diff <= 30) return { label: `${diff}d`, color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' }
  return { label: `${diff}d`, color: '#22c55e', bg: 'rgba(34,197,94,0.15)' }
}

export default function Preventivos() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('plan_preventivos')
      .select('*')
      .order('proximo_mto', { ascending: true })
    if (error) {
      setError(error.message)
      setItems([])
    } else {
      setItems(data || [])
    }
    setLoading(false)
  }

  const openNew = () => {
    setEditing(null)
    setForm({ ...emptyForm })
    setShowModal(true)
  }

  const openEdit = (item) => {
    setEditing(item)
    setForm({ ...item })
    setShowModal(true)
  }

  const handleSave = async () => {
    setSaving(true)
    const payload = { ...form }
    if (payload.frecuencia_me === '') payload.frecuencia_me = null
    if (payload.hs_lider === '') payload.hs_lider = null
    if (payload.hs_hombre === '') payload.hs_hombre = null
    if (payload.ultimo_mto === '') payload.ultimo_mto = null
    if (payload.proximo_mto === '') payload.proximo_mto = null
    delete payload.id
    delete payload.created_at

    if (editing) {
      await supabase.from('plan_preventivos').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('plan_preventivos').insert([payload])
    }
    setShowModal(false)
    fetchData()
    setSaving(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este registro?')) return
    await supabase.from('plan_preventivos').delete().eq('id', id)
    fetchData()
  }

  const filtered = items.filter(i =>
    !search ||
    i.detalle?.toLowerCase().includes(search.toLowerCase()) ||
    i.sector?.toLowerCase().includes(search.toLowerCase()) ||
    i.tipo?.toLowerCase().includes(search.toLowerCase()) ||
    i.nivel?.toLowerCase().includes(search.toLowerCase())
  )

  const field = (key, label, type = 'text') => (
    <div>
      <label style={labelStyle}>{label}</label>
      <input
        type={type}
        value={form[key] || ''}
        onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
        style={inputStyle}
      />
    </div>
  )

  const selectField = (key, label, options) => (
    <div>
      <label style={labelStyle}>{label}</label>
      <select
        value={form[key] || ''}
        onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
        style={{ ...inputStyle, cursor: 'pointer' }}
      >
        <option value="">Seleccionar...</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )

  return (
    <div style={{ padding: '32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 700 }}>Plan Preventivos</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            {loading ? 'Cargando...' : `${filtered.length} registros`}
          </p>
        </div>
        <button onClick={openNew} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: 'var(--accent)', color: '#0a0e1a', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 700, fontFamily: 'Barlow Condensed, sans-serif', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <Plus size={16} /> Nuevo Plan
        </button>
      </div>

      {/* Buscador */}
      <div style={{ position: 'relative', marginBottom: '20px', maxWidth: '400px' }}>
        <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por sector, tipo, detalle..."
          style={{ ...inputStyle, paddingLeft: '36px', background: 'var(--bg-card)' }}
        />
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', padding: '12px 16px', marginBottom: '20px', color: '#ef4444', fontSize: '14px' }}>
          ⚠️ Error al cargar datos: {error}
        </div>
      )}

      {/* Tabla */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
                {['Nivel', 'Tipo', 'Sector', 'Detalle', 'Frec. (meses)', 'Último Mto', 'Próximo Mto', 'Estado', 'Acciones'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No hay registros</td></tr>
              ) : filtered.map(item => {
                const status = proximoStatus(item.proximo_mto)
                return (
                  <tr key={item.id}
                    style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: nivelColor(item.nivel), background: `${nivelColor(item.nivel)}22`, padding: '3px 8px', borderRadius: '4px' }}>
                        {item.nivel || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Wrench size={12} color="var(--text-muted)" />
                        {item.tipo || '—'}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 600, color: 'var(--accent)' }}>{item.sector || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--text-primary)', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.detalle}>{item.detalle || '—'}</td>
                    <td style={{ padding: '12px 16px', fontSize: '13px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} color="var(--text-muted)" />
                        {item.frecuencia_me ?? '—'}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--text-muted)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={12} color="var(--text-muted)" />
                        {item.ultimo_mto || '—'}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '13px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={12} color="var(--text-muted)" />
                        {item.proximo_mto || '—'}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {status ? (
                        <span style={{ fontSize: '11px', fontWeight: 700, color: status.color, background: status.bg, padding: '3px 8px', borderRadius: '4px', whiteSpace: 'nowrap' }}>
                          {status.label}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => openEdit(item)} style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '6px', padding: '6px', cursor: 'pointer', color: '#3b82f6' }}>
                          <Edit2 size={13} />
                        </button>
                        <button onClick={() => handleDelete(item.id)} style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', padding: '6px', cursor: 'pointer', color: '#ef4444' }}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <Modal title={editing ? 'Editar Plan Preventivo' : 'Nuevo Plan Preventivo'} onClose={() => setShowModal(false)}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {selectField('nivel', 'Nivel', ['Revisión', 'Mantenimiento', 'Crítico'])}
            {field('tipo', 'Tipo')}
            {field('sector', 'Sector')}
            {field('frecuencia_me', 'Frecuencia (meses)', 'number')}
            {field('hs_lider', 'Horas Líder', 'number')}
            {field('hs_hombre', 'Horas Hombre', 'number')}
            {field('ultimo_mto', 'Último Mantenimiento', 'date')}
            {field('proximo_mto', 'Próximo Mantenimiento', 'date')}
          </div>
          <div style={{ marginTop: '16px' }}>
            <label style={labelStyle}>Detalle</label>
            <textarea
              value={form.detalle || ''}
              onChange={e => setForm(p => ({ ...p, detalle: e.target.value }))}
              rows={3}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
            <button onClick={() => setShowModal(false)} style={{ padding: '10px 20px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '14px' }}>
              Cancelar
            </button>
            <button onClick={handleSave} disabled={saving} style={{ padding: '10px 24px', background: 'var(--accent)', color: '#0a0e1a', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 700, fontFamily: 'Barlow Condensed, sans-serif', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
