import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import { Plus, Edit2, Trash2, X } from 'lucide-react'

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

const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '16px', width: '100%', maxWidth: '440px', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
        </div>
        <div style={{ padding: '24px' }}>{children}</div>
      </div>
    </div>
  )
}

const emptyForm = { anio: new Date().getFullYear(), mes: 1, costo_lider: '', costo_personal: '' }

export default function Costos() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    setLoading(true)
    const { data } = await supabase.from('costos_hora').select('*').order('anio', { ascending: false }).order('mes', { ascending: false })
    setItems(data || [])
    setLoading(false)
  }

  const openNew = () => { setEditing(null); setForm(emptyForm); setShowModal(true) }
  const openEdit = (item) => { setEditing(item); setForm({ ...item }); setShowModal(true) }

  const handleSave = async () => {
    setSaving(true)
    const payload = { anio: Number(form.anio), mes: Number(form.mes), costo_lider: Number(form.costo_lider), costo_personal: Number(form.costo_personal) }
    if (editing) {
      await supabase.from('costos_hora').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('costos_hora').insert([payload])
    }
    setShowModal(false)
    fetchData()
    setSaving(false)
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este registro?')) return
    await supabase.from('costos_hora').delete().eq('id', id)
    fetchData()
  }

  const formatCurrency = (v) => v != null ? `$${Number(v).toLocaleString('es-AR', { minimumFractionDigits: 2 })}` : '—'

  return (
    <div style={{ padding: '32px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 700 }}>Costos por Hora</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Tarifas mensuales de líder y personal</p>
        </div>
        <button onClick={openNew} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: 'var(--accent)', color: '#0a0e1a', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 700, fontFamily: 'Barlow Condensed, sans-serif', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <Plus size={16} /> Agregar Período
        </button>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
              {['Año', 'Mes', 'Costo Líder / Hora', 'Costo Personal / Hora', 'Acciones'].map(h => (
                <th key={h} style={{ padding: '12px 24px', textAlign: 'left', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No hay registros</td></tr>
            ) : items.map(item => (
              <tr key={item.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: '16px 24px', fontFamily: 'Barlow Condensed', fontSize: '18px', fontWeight: 700, color: 'var(--accent)' }}>{item.anio}</td>
                <td style={{ padding: '16px 24px', fontSize: '14px' }}>{MESES[(item.mes || 1) - 1]}</td>
                <td style={{ padding: '16px 24px', fontSize: '15px', fontWeight: 600, color: '#22c55e' }}>{formatCurrency(item.costo_lider)}</td>
                <td style={{ padding: '16px 24px', fontSize: '15px', fontWeight: 600, color: '#3b82f6' }}>{formatCurrency(item.costo_personal)}</td>
                <td style={{ padding: '16px 24px' }}>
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
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editing ? 'Editar Período' : 'Nuevo Período de Costos'} onClose={() => setShowModal(false)}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={labelStyle}>Año</label>
              <input type="number" value={form.anio} onChange={e => setForm(p => ({ ...p, anio: e.target.value }))} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Mes</label>
              <select value={form.mes} onChange={e => setForm(p => ({ ...p, mes: e.target.value }))} style={{ ...inputStyle, cursor: 'pointer' }}>
                {MESES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Costo Líder / Hora ($)</label>
              <input type="number" value={form.costo_lider} onChange={e => setForm(p => ({ ...p, costo_lider: e.target.value }))} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Costo Personal / Hora ($)</label>
              <input type="number" value={form.costo_personal} onChange={e => setForm(p => ({ ...p, costo_personal: e.target.value }))} style={inputStyle} />
            </div>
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
