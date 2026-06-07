'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

type Author = { id: string; name: string; email: string }

type Book = {
  id: string
  title: string
  description: string | null
  isbn: string | null
  publishedYear: number | null
  genre: string | null
  pages: number | null
  authorId: string
  author: Author
}

type Pagination = {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

type BookForm = {
  title: string
  description: string
  isbn: string
  publishedYear: string
  genre: string
  pages: string
  authorId: string
}

const EMPTY_BOOK: BookForm = {
  title: '', description: '', isbn: '', publishedYear: '', genre: '', pages: '', authorId: '',
}

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Fecha de creación' },
  { value: 'title', label: 'Título' },
  { value: 'publishedYear', label: 'Año de publicación' },
]

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('')
  const [authorId, setAuthorId] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)

  const [availableGenres, setAvailableGenres] = useState<string[]>([])
  const [authors, setAuthors] = useState<Author[]>([])

  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<BookForm>(EMPTY_BOOK)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load authors and genres once
  useEffect(() => {
    fetch('/api/authors')
      .then(r => r.json())
      .then((data: Author[]) => setAuthors(data))
      .catch(() => {})

    fetch('/api/books')
      .then(r => r.json())
      .then((data: Book[]) => {
        const genres = [...new Set(data.map(b => b.genre).filter((g): g is string => Boolean(g)))]
        setAvailableGenres(genres.sort())
      })
      .catch(() => {})
  }, [])

  // Debounce search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 400)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [searchInput])

  const fetchBooks = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        search,
        genre,
        authorName: '',
        page: page.toString(),
        limit: '10',
        sortBy,
        order,
      })
      if (authorId) {
        const found = authors.find(a => a.id === authorId)
        if (found) params.set('authorName', found.name)
      }
      const res = await fetch(`/api/books/search?${params}`)
      if (!res.ok) throw new Error()
      const data = await res.json()
      setBooks(data.data)
      setPagination(data.pagination)
    } catch {
      setBooks([])
      setPagination(null)
    } finally {
      setLoading(false)
    }
  }, [search, genre, authorId, page, sortBy, order, authors])

  useEffect(() => { fetchBooks() }, [fetchBooks])

  function openCreate() {
    setEditingId(null)
    setForm(EMPTY_BOOK)
    setFormError('')
    setShowModal(true)
  }

  function openEdit(b: Book) {
    setEditingId(b.id)
    setForm({
      title: b.title,
      description: b.description ?? '',
      isbn: b.isbn ?? '',
      publishedYear: b.publishedYear?.toString() ?? '',
      genre: b.genre ?? '',
      pages: b.pages?.toString() ?? '',
      authorId: b.authorId,
    })
    setFormError('')
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingId(null)
    setForm(EMPTY_BOOK)
    setFormError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setFormError('')
    try {
      const url = editingId ? `/api/books/${editingId}` : '/api/books'
      const res = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          publishedYear: form.publishedYear ? parseInt(form.publishedYear) : null,
          pages: form.pages ? parseInt(form.pages) : null,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setFormError(data.error || 'Error al guardar'); return }
      closeModal()
      fetchBooks()
    } catch {
      setFormError('Error de conexión')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(id: string, title: string) {
    if (!confirm(`¿Eliminar "${title}"?`)) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/books/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      fetchBooks()
    } catch {
      alert('Error al eliminar el libro')
    } finally {
      setDeletingId(null)
    }
  }

  function resetFilters() {
    setSearchInput('')
    setSearch('')
    setGenre('')
    setAuthorId('')
    setSortBy('createdAt')
    setOrder('desc')
    setPage(1)
  }

  const hasFilters = search || genre || authorId

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Libros</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {pagination ? `${pagination.total} resultado${pagination.total !== 1 ? 's' : ''} encontrado${pagination.total !== 1 ? 's' : ''}` : 'Buscando...'}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Nuevo Libro</button>
      </div>

      {/* Filters */}
      <div className="card mb-6 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2">
            <input
              className="input"
              placeholder="Buscar por título..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />
          </div>
          <select
            className="input"
            value={genre}
            onChange={e => { setGenre(e.target.value); setPage(1) }}
          >
            <option value="">Todos los géneros</option>
            {availableGenres.map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <select
            className="input"
            value={authorId}
            onChange={e => { setAuthorId(e.target.value); setPage(1) }}
          >
            <option value="">Todos los autores</option>
            {authors.map(a => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3 mt-3">
          <select
            className="input flex-1"
            value={sortBy}
            onChange={e => { setSortBy(e.target.value); setPage(1) }}
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <select
            className="input flex-1"
            value={order}
            onChange={e => { setOrder(e.target.value); setPage(1) }}
          >
            <option value="desc">Descendente</option>
            <option value="asc">Ascendente</option>
          </select>
          {hasFilters && (
            <button onClick={resetFilters} className="btn-ghost whitespace-nowrap">
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="card flex items-center justify-center py-16 text-gray-400">
          Buscando libros...
        </div>
      ) : books.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <p className="text-gray-500 mb-2">No se encontraron libros.</p>
          {hasFilters && (
            <button onClick={resetFilters} className="btn-secondary mt-2">Limpiar filtros</button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {books.map(book => (
              <BookCard
                key={book.id}
                book={book}
                onEdit={() => openEdit(book)}
                onDelete={() => handleDelete(book.id, book.title)}
                deleting={deletingId === book.id}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPage(p => p - 1)}
                disabled={!pagination.hasPrev}
                className="btn-secondary px-3 py-2 disabled:opacity-40"
              >
                ←
              </button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === pagination.totalPages || Math.abs(p - page) <= 2)
                .reduce<(number | '...')[]>((acc, p, idx, arr) => {
                  if (idx > 0 && (p as number) - (arr[idx - 1] as number) > 1) acc.push('...')
                  acc.push(p)
                  return acc
                }, [])
                .map((p, i) =>
                  p === '...' ? (
                    <span key={`ellipsis-${i}`} className="px-2 text-gray-400">…</span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p as number)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                        page === p
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={!pagination.hasNext}
                className="btn-secondary px-3 py-2 disabled:opacity-40"
              >
                →
              </button>
            </div>
          )}
        </>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
              <h2 className="font-semibold text-gray-900">
                {editingId ? 'Editar Libro' : 'Nuevo Libro'}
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
                <label className="label">Título *</label>
                <input
                  className="input"
                  value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="Título del libro"
                  required
                />
              </div>
              <div>
                <label className="label">Autor *</label>
                <select
                  className="input"
                  value={form.authorId}
                  onChange={e => setForm(p => ({ ...p, authorId: e.target.value }))}
                  required
                >
                  <option value="">Seleccionar autor...</option>
                  {authors.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Género</label>
                  <input
                    className="input"
                    value={form.genre}
                    onChange={e => setForm(p => ({ ...p, genre: e.target.value }))}
                    placeholder="Novela, Cuento..."
                  />
                </div>
                <div>
                  <label className="label">ISBN</label>
                  <input
                    className="input"
                    value={form.isbn}
                    onChange={e => setForm(p => ({ ...p, isbn: e.target.value }))}
                    placeholder="978-..."
                  />
                </div>
                <div>
                  <label className="label">Año de publicación</label>
                  <input
                    type="number"
                    className="input"
                    value={form.publishedYear}
                    onChange={e => setForm(p => ({ ...p, publishedYear: e.target.value }))}
                    placeholder="2024"
                  />
                </div>
                <div>
                  <label className="label">Páginas</label>
                  <input
                    type="number"
                    className="input"
                    value={form.pages}
                    onChange={e => setForm(p => ({ ...p, pages: e.target.value }))}
                    placeholder="320"
                    min={1}
                  />
                </div>
              </div>
              <div>
                <label className="label">Descripción</label>
                <textarea
                  className="input min-h-[80px] resize-none"
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Sinopsis del libro..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="btn-secondary flex-1">Cancelar</button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Guardando...' : editingId ? 'Actualizar' : 'Crear Libro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

function BookCard({
  book,
  onEdit,
  onDelete,
  deleting,
}: {
  book: Book
  onEdit: () => void
  onDelete: () => void
  deleting: boolean
}) {
  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-gray-900 leading-tight">{book.title}</h3>
        {book.genre && (
          <span className="badge bg-purple-50 text-purple-700 shrink-0">{book.genre}</span>
        )}
      </div>
      <p className="text-sm text-gray-600">{book.author.name}</p>
      {book.description && (
        <p className="text-xs text-gray-500 line-clamp-2">{book.description}</p>
      )}
      <div className="flex items-center gap-3 text-xs text-gray-400 mt-auto">
        {book.publishedYear && <span>{book.publishedYear}</span>}
        {book.pages && <span>{book.pages} págs.</span>}
        {book.isbn && <span className="font-mono truncate">{book.isbn}</span>}
      </div>
      <div className="flex gap-2 pt-2 border-t border-gray-100">
        <button onClick={onEdit} className="btn bg-yellow-50 text-yellow-700 hover:bg-yellow-100 flex-1 py-1.5 text-xs">
          Editar
        </button>
        <button
          onClick={onDelete}
          disabled={deleting}
          className="btn bg-red-50 text-red-700 hover:bg-red-100 flex-1 py-1.5 text-xs disabled:opacity-50"
        >
          {deleting ? '...' : 'Eliminar'}
        </button>
      </div>
    </div>
  )
}
