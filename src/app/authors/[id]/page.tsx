'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

type Author = {
  id: string
  name: string
  email: string
  bio: string | null
  nationality: string | null
  birthYear: number | null
}

type Book = {
  id: string
  title: string
  description: string | null
  isbn: string | null
  publishedYear: number | null
  genre: string | null
  pages: number | null
  authorId: string
}

type Stats = {
  authorId: string
  authorName: string
  totalBooks: number
  firstBook: { title: string; year: number } | null
  latestBook: { title: string; year: number } | null
  averagePages: number | null
  genres: string[]
  longestBook: { title: string; pages: number } | null
  shortestBook: { title: string; pages: number } | null
}

type AuthorForm = {
  name: string
  email: string
  bio: string
  nationality: string
  birthYear: string
}

type BookForm = {
  title: string
  description: string
  isbn: string
  publishedYear: string
  genre: string
  pages: string
}

const EMPTY_BOOK: BookForm = { title: '', description: '', isbn: '', publishedYear: '', genre: '', pages: '' }

export default function AuthorDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [author, setAuthor] = useState<Author | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [showEditAuthor, setShowEditAuthor] = useState(false)
  const [authorForm, setAuthorForm] = useState<AuthorForm>({ name: '', email: '', bio: '', nationality: '', birthYear: '' })
  const [authorFormError, setAuthorFormError] = useState('')
  const [savingAuthor, setSavingAuthor] = useState(false)

  const [showAddBook, setShowAddBook] = useState(false)
  const [editingBookId, setEditingBookId] = useState<string | null>(null)
  const [bookForm, setBookForm] = useState<BookForm>(EMPTY_BOOK)
  const [bookFormError, setBookFormError] = useState('')
  const [savingBook, setSavingBook] = useState(false)
  const [deletingBookId, setDeletingBookId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [authorRes, statsRes, booksRes] = await Promise.all([
        fetch(`/api/authors/${id}`),
        fetch(`/api/authors/${id}/stats`),
        fetch(`/api/authors/${id}/books`),
      ])
      if (authorRes.status === 404) { setNotFound(true); return }
      if (!authorRes.ok) throw new Error()
      const [authorData, statsData, booksData] = await Promise.all([
        authorRes.json(),
        statsRes.ok ? statsRes.json() : null,
        booksRes.ok ? booksRes.json() : [],
      ])
      setAuthor(authorData)
      setStats(statsData)
      setBooks(booksData)
    } catch {
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { loadData() }, [loadData])

  function openEditAuthor() {
    if (!author) return
    setAuthorForm({
      name: author.name,
      email: author.email,
      bio: author.bio ?? '',
      nationality: author.nationality ?? '',
      birthYear: author.birthYear?.toString() ?? '',
    })
    setAuthorFormError('')
    setShowEditAuthor(true)
  }

  async function handleSaveAuthor(e: React.FormEvent) {
    e.preventDefault()
    setSavingAuthor(true)
    setAuthorFormError('')
    try {
      const res = await fetch(`/api/authors/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...authorForm,
          birthYear: authorForm.birthYear ? parseInt(authorForm.birthYear) : null,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setAuthorFormError(data.error || 'Error al guardar'); return }
      setShowEditAuthor(false)
      loadData()
    } catch {
      setAuthorFormError('Error de conexión')
    } finally {
      setSavingAuthor(false)
    }
  }

  async function handleDeleteAuthor() {
    if (!author) return
    if (!confirm(`¿Eliminar a "${author.name}"? Se eliminarán también sus libros.`)) return
    const res = await fetch(`/api/authors/${id}`, { method: 'DELETE' })
    if (res.ok) router.push('/')
    else alert('Error al eliminar el autor')
  }

  function openAddBook() {
    setEditingBookId(null)
    setBookForm(EMPTY_BOOK)
    setBookFormError('')
    setShowAddBook(true)
  }

  function openEditBook(b: Book) {
    setEditingBookId(b.id)
    setBookForm({
      title: b.title,
      description: b.description ?? '',
      isbn: b.isbn ?? '',
      publishedYear: b.publishedYear?.toString() ?? '',
      genre: b.genre ?? '',
      pages: b.pages?.toString() ?? '',
    })
    setBookFormError('')
    setShowAddBook(true)
  }

  async function handleSaveBook(e: React.FormEvent) {
    e.preventDefault()
    setSavingBook(true)
    setBookFormError('')
    try {
      const url = editingBookId
        ? `/api/books/${editingBookId}`
        : `/api/authors/${id}/books`
      const res = await fetch(url, {
        method: editingBookId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...bookForm,
          publishedYear: bookForm.publishedYear ? parseInt(bookForm.publishedYear) : null,
          pages: bookForm.pages ? parseInt(bookForm.pages) : null,
          ...(!editingBookId && { authorId: id }),
        }),
      })
      const data = await res.json()
      if (!res.ok) { setBookFormError(data.error || 'Error al guardar'); return }
      setShowAddBook(false)
      loadData()
    } catch {
      setBookFormError('Error de conexión')
    } finally {
      setSavingBook(false)
    }
  }

  async function handleDeleteBook(bookId: string, title: string) {
    if (!confirm(`¿Eliminar "${title}"?`)) return
    setDeletingBookId(bookId)
    try {
      const res = await fetch(`/api/books/${bookId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      loadData()
    } catch {
      alert('Error al eliminar el libro')
    } finally {
      setDeletingBookId(null)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-24 text-gray-400">Cargando...</div>
  }

  if (notFound || !author) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-gray-500 mb-4">Autor no encontrado.</p>
        <Link href="/" className="btn-primary">Volver al Dashboard</Link>
      </div>
    )
  }

  return (
    <>
      {/* Back */}
      <Link href="/" className="btn-ghost mb-6 -ml-2 inline-flex">← Dashboard</Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-1 space-y-6">
          {/* Author info */}
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">{author.name}</h2>
            </div>
            <dl className="space-y-2 text-sm">
              <InfoRow label="Email" value={author.email} />
              <InfoRow label="Nacionalidad" value={author.nationality} />
              <InfoRow label="Año nac." value={author.birthYear?.toString()} />
              {author.bio && (
                <div className="pt-2 border-t border-gray-100">
                  <dt className="text-xs font-medium text-gray-500 mb-1">Biografía</dt>
                  <dd className="text-gray-700 leading-relaxed">{author.bio}</dd>
                </div>
              )}
            </dl>
            <div className="flex gap-2 mt-5 pt-4 border-t border-gray-100">
              <button onClick={openEditAuthor} className="btn-secondary flex-1 py-2">Editar</button>
              <button onClick={handleDeleteAuthor} className="btn-danger flex-1 py-2">Eliminar</button>
            </div>
          </div>

          {/* Stats */}
          {stats && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-4">Estadísticas</h3>
              <div className="space-y-3 text-sm">
                <StatRow label="Total de libros" value={stats.totalBooks.toString()} highlight />
                {stats.averagePages && (
                  <StatRow label="Promedio de páginas" value={`${stats.averagePages} págs.`} />
                )}
                {stats.firstBook && (
                  <StatRow label="Primer libro" value={`${stats.firstBook.title} (${stats.firstBook.year})`} />
                )}
                {stats.latestBook && stats.latestBook.title !== stats.firstBook?.title && (
                  <StatRow label="Último libro" value={`${stats.latestBook.title} (${stats.latestBook.year})`} />
                )}
                {stats.longestBook && (
                  <StatRow label="Libro más largo" value={`${stats.longestBook.title} — ${stats.longestBook.pages} págs.`} />
                )}
                {stats.shortestBook && stats.shortestBook.title !== stats.longestBook?.title && (
                  <StatRow label="Libro más corto" value={`${stats.shortestBook.title} — ${stats.shortestBook.pages} págs.`} />
                )}
                {stats.genres.length > 0 && (
                  <div className="pt-2 border-t border-gray-100">
                    <dt className="text-xs font-medium text-gray-500 mb-2">Géneros</dt>
                    <div className="flex flex-wrap gap-1.5">
                      {stats.genres.map(g => (
                        <span key={g} className="badge bg-purple-50 text-purple-700">{g}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right column — Books */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Libros ({books.length})
            </h3>
            <button onClick={openAddBook} className="btn-primary">+ Nuevo Libro</button>
          </div>

          {books.length === 0 ? (
            <div className="card flex flex-col items-center justify-center py-12 text-center">
              <p className="text-gray-500 mb-3">Este autor no tiene libros registrados.</p>
              <button onClick={openAddBook} className="btn-primary">Agregar primer libro</button>
            </div>
          ) : (
            <div className="space-y-3">
              {books.map(book => (
                <div key={book.id} className="card p-4 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-medium text-gray-900">{book.title}</h4>
                      {book.genre && (
                        <span className="badge bg-purple-50 text-purple-700">{book.genre}</span>
                      )}
                    </div>
                    {book.description && (
                      <p className="text-sm text-gray-500 mt-1 line-clamp-2">{book.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      {book.publishedYear && <span>{book.publishedYear}</span>}
                      {book.pages && <span>{book.pages} págs.</span>}
                      {book.isbn && <span className="font-mono">{book.isbn}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => openEditBook(book)}
                      className="btn bg-yellow-50 text-yellow-700 hover:bg-yellow-100 px-3 py-1.5 text-xs"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDeleteBook(book.id, book.title)}
                      disabled={deletingBookId === book.id}
                      className="btn bg-red-50 text-red-700 hover:bg-red-100 px-3 py-1.5 text-xs disabled:opacity-50"
                    >
                      {deletingBookId === book.id ? '...' : 'Eliminar'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Author Modal */}
      {showEditAuthor && (
        <Modal title="Editar Autor" onClose={() => setShowEditAuthor(false)}>
          <form onSubmit={handleSaveAuthor} className="space-y-4">
            {authorFormError && <FormError msg={authorFormError} />}
            <div>
              <label className="label">Nombre *</label>
              <input className="input" value={authorForm.name} onChange={e => setAuthorForm(p => ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label className="label">Email *</label>
              <input type="email" className="input" value={authorForm.email} onChange={e => setAuthorForm(p => ({ ...p, email: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Nacionalidad</label>
                <input className="input" value={authorForm.nationality} onChange={e => setAuthorForm(p => ({ ...p, nationality: e.target.value }))} />
              </div>
              <div>
                <label className="label">Año de nacimiento</label>
                <input type="number" className="input" value={authorForm.birthYear} onChange={e => setAuthorForm(p => ({ ...p, birthYear: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="label">Biografía</label>
              <textarea className="input min-h-[80px] resize-none" value={authorForm.bio} onChange={e => setAuthorForm(p => ({ ...p, bio: e.target.value }))} />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowEditAuthor(false)} className="btn-secondary flex-1">Cancelar</button>
              <button type="submit" disabled={savingAuthor} className="btn-primary flex-1">
                {savingAuthor ? 'Guardando...' : 'Actualizar'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add/Edit Book Modal */}
      {showAddBook && (
        <Modal title={editingBookId ? 'Editar Libro' : 'Nuevo Libro'} onClose={() => setShowAddBook(false)}>
          <form onSubmit={handleSaveBook} className="space-y-4">
            {bookFormError && <FormError msg={bookFormError} />}
            <div>
              <label className="label">Título *</label>
              <input className="input" value={bookForm.title} onChange={e => setBookForm(p => ({ ...p, title: e.target.value }))} placeholder="Título del libro" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Género</label>
                <input className="input" value={bookForm.genre} onChange={e => setBookForm(p => ({ ...p, genre: e.target.value }))} placeholder="Novela..." />
              </div>
              <div>
                <label className="label">ISBN</label>
                <input className="input" value={bookForm.isbn} onChange={e => setBookForm(p => ({ ...p, isbn: e.target.value }))} placeholder="978-..." />
              </div>
              <div>
                <label className="label">Año de publicación</label>
                <input type="number" className="input" value={bookForm.publishedYear} onChange={e => setBookForm(p => ({ ...p, publishedYear: e.target.value }))} placeholder="2024" />
              </div>
              <div>
                <label className="label">Páginas</label>
                <input type="number" className="input" value={bookForm.pages} onChange={e => setBookForm(p => ({ ...p, pages: e.target.value }))} placeholder="320" min={1} />
              </div>
            </div>
            <div>
              <label className="label">Descripción</label>
              <textarea className="input min-h-[70px] resize-none" value={bookForm.description} onChange={e => setBookForm(p => ({ ...p, description: e.target.value }))} placeholder="Sinopsis..." />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowAddBook(false)} className="btn-secondary flex-1">Cancelar</button>
              <button type="submit" disabled={savingBook} className="btn-primary flex-1">
                {savingBook ? 'Guardando...' : editingBookId ? 'Actualizar' : 'Crear Libro'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

function FormError({ msg }: { msg: string }) {
  return (
    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{msg}</p>
  )
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex gap-2">
      <dt className="text-gray-500 w-24 shrink-0">{label}</dt>
      <dd className="text-gray-900 font-medium">{value}</dd>
    </div>
  )
}

function StatRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-gray-500">{label}</dt>
      <dd className={`font-semibold text-right ${highlight ? 'text-blue-700 text-lg' : 'text-gray-900'}`}>{value}</dd>
    </div>
  )
}
