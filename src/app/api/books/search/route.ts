import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/src/lib/prisma'

const VALID_SORT_FIELDS = ['title', 'publishedYear', 'createdAt'] as const
type SortField = typeof VALID_SORT_FIELDS[number]

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams

    const search = sp.get('search') || ''
    const genre = sp.get('genre') || ''
    const authorName = sp.get('authorName') || ''
    const page = Math.max(1, parseInt(sp.get('page') || '1') || 1)
    const rawLimit = parseInt(sp.get('limit') || '10') || 10
    const limit = Math.min(50, Math.max(1, rawLimit))
    const rawSort = sp.get('sortBy') || 'createdAt'
    const sortField: SortField = VALID_SORT_FIELDS.includes(rawSort as SortField)
      ? (rawSort as SortField)
      : 'createdAt'
    const order = sp.get('order') === 'asc' ? 'asc' : 'desc'

    const where = {
      ...(search && { title: { contains: search, mode: 'insensitive' as const } }),
      ...(genre && { genre }),
      ...(authorName && {
        author: { name: { contains: authorName, mode: 'insensitive' as const } },
      }),
    }

    const [total, data] = await Promise.all([
      prisma.book.count({ where }),
      prisma.book.findMany({
        where,
        include: {
          author: { select: { id: true, name: true, email: true } },
        },
        orderBy: { [sortField]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ])

    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    })
  } catch (error) {
    console.log(error)
    return NextResponse.json({ error: 'Error al buscar libros' }, { status: 500 })
  }
}
