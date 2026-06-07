'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'

type Author = {
  id: string
  name: string
  email: string
  bio: string | null
  nationality: string | null
  birthYear: number | null
  books: { id: string }[]
  _count: { books: number }
}

type AuthorForm = {
  name: string
  email: string
  bio: string
  nationality: string
  birthYear: string
}

const EMPTY_FORM: AuthorForm = { name: '', email: '', bio: '', nationality: '', birthYear: '' }

export default function DashboardPage() {
  const [authors, setAuthors] = useState<Author[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<AuthorForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadAuthors = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/authors')
      if (!res.ok) throw new Error()
      setAuthors(await res.json())
    } catch {
      setError('No se pudieron cargar los autores.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadAuthors() }, [loadAuthors])

  const totalBooks = authors.reduce((s, a) => s + a._count.books, 0)

  function openCreate() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setShowModal(true)
  }

  function openEdit(a: Author) {
    setEditingId(a.id)
    setForm({
      name: a.name,
      email: a.email,
      bio: a.bio ?? '',
      nationality: a.nationality ?? '',
      birthYear: a.birthYear?.toString() ?? '',
    })
    setFormError('')
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setFormError('')
    try {
      const url = editingId ? `/api/authors/${editingId}` : '/api/authors'
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          birthYear: form.birthYear ? parseInt(form.birthYear) : null,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setFormError(data.error || 'Error al guardar'); return }
      closeModal()
      loadAuthors()
    } catch {
      setFormError('Error de conexión')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`¿Eliminar a "${name}"? Se eliminarán también sus libros.`)) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/authors/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      loadAuthors()
    } catch {
      alert('Error al eliminar el autor')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Autores" value={authors.length} color="blue" />
        <StatCard label="Total Libros" value={totalBooks} color="green" />
        <StatCard label="Autores sin libros" value={authors.filter(a => a._count.books === 0).length} color="yellow" />
        <StatCard label="Promedio libros/autor" value={authors.length ? Math.round(totalBooks / authors.length) : 0} color="purple" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Autores</h1>
          <p className="text-sm text-gray-500 mt-0.5">Gestiona los autores de la biblioteca</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          + Nuevo Autor
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="card flex items-center justify-center py-16 text-gray-400">
          Cargando autores...
        </div>
      ) : authors.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <p className="text-gray-500 mb-4">No hay autores registrados.</p>
          <button onClick={openCreate} className="btn-primary">Crear primer autor</button>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Nombre</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Email</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Nacionalidad</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Año Nac.</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Libros</th>
                  <th className="text-center px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {authors.map(author => (
                  <tr key={author.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-gray-900">{author.name}</td>
                    <td className="px-5 py-3.5 text-gray-600">{author.email}</td>
                    <td className="px-5 py-3.5 text-gray-600">{author.nationality || '—'}</td>
                    <td className="px-5 py-3.5 text-gray-600">{author.birthYear || '—'}</td>
                    <td className="px-5 py-3.5 text-center">
                      <span className="badge bg-blue-50 text-blue-700">{author._count.books}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          href={`/authors/${author.id}`}
                          className="btn bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1 text-xs"
                        >
                          Ver
                        </Link>
                        <button
                          onClick={() => openEdit(author)}
                          className="btn bg-yellow-50 text-yellow-700 hover:bg-yellow-100 px-3 py-1 text-xs"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(author.id, author.name)}
                          disabled={deletingId === author.id}
                          className="btn bg-red-50 text-red-700 hover:bg-red-100 px-3 py-1 text-xs disabled:opacity-50"
                        >
                          {deletingId === author.id ? '...' : 'Eliminar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">
                {editingId ? 'Editar Autor' : 'Nuevo Autor'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
              <div>
                <label className="label">Nombre *</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="Nombre completo"
                  required
                />
              </div>
              <div>
                <label className="label">Email *</label>
                <input
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="correo@ejemplo.com"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Nacionalidad</label>
                  <input
                    className="input"
                    value={form.nationality}
                    onChange={e => setForm(p => ({ ...p, nationality: e.target.value }))}
                    placeholder="Colombiano"
                  />
                </div>
                <div>
                  <label className="label">Año de nacimiento</label>
                  <input
                    type="number"
                    className="input"
                    value={form.birthYear}
                    onChange={e => setForm(p => ({ ...p, birthYear: e.target.value }))}
                    placeholder="1950"
                    min={1000}
                    max={new Date().getFullYear()}
                  />
                </div>
              </div>
              <div>
                <label className="label">Biografía</label>
                <textarea
                  className="input min-h-[80px] resize-none"
                  value={form.bio}
                  onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
                  placeholder="Breve descripción del autor..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">
                  Cancelar
                </button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Guardando...' : editingId ? 'Actualizar' : 'Crear Autor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

function StatCard({ label, value, color }: { label: string; value: number; color: 'blue' | 'green' | 'yellow' | 'purple' }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    purple: 'bg-purple-50 text-purple-700',
  }
  return (
    <div className={`rounded-xl p-5 ${colors[color]}`}>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
  )
}
