import { NextResponse } from 'next/server'
import { prisma } from '@/src/lib/prisma'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const author = await prisma.author.findUnique({
      where: { id },
      include: { books: true },
    })

    if (!author) {
      return NextResponse.json({ error: 'Autor no encontrado' }, { status: 404 })
    }

    const books = author.books

    if (books.length === 0) {
      return NextResponse.json({
        authorId: id,
        authorName: author.name,
        totalBooks: 0,
        firstBook: null,
        latestBook: null,
        averagePages: null,
        genres: [],
        longestBook: null,
        shortestBook: null,
      })
    }

    const withYear = books.filter(b => b.publishedYear !== null)
    const withPages = books.filter(b => b.pages !== null && b.pages > 0)

    const firstBook = withYear.length > 0
      ? withYear.reduce((a, b) => (a.publishedYear! < b.publishedYear! ? a : b))
      : null

    const latestBook = withYear.length > 0
      ? withYear.reduce((a, b) => (a.publishedYear! > b.publishedYear! ? a : b))
      : null

    const averagePages = withPages.length > 0
      ? Math.round(withPages.reduce((sum, b) => sum + b.pages!, 0) / withPages.length)
      : null

    const genres = [...new Set(books.map(b => b.genre).filter((g): g is string => g !== null))]

    const longestBook = withPages.length > 0
      ? withPages.reduce((a, b) => (a.pages! > b.pages! ? a : b))
      : null

    const shortestBook = withPages.length > 0
      ? withPages.reduce((a, b) => (a.pages! < b.pages! ? a : b))
      : null

    return NextResponse.json({
      authorId: id,
      authorName: author.name,
      totalBooks: books.length,
      firstBook: firstBook ? { title: firstBook.title, year: firstBook.publishedYear } : null,
      latestBook: latestBook ? { title: latestBook.title, year: latestBook.publishedYear } : null,
      averagePages,
      genres,
      longestBook: longestBook ? { title: longestBook.title, pages: longestBook.pages } : null,
      shortestBook: shortestBook ? { title: shortestBook.title, pages: shortestBook.pages } : null,
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json(
      { error: 'Error al obtener estadísticas del autor' },
      { status: 500 }
    )
  }
}
