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
      include: {
        books: true,
        _count: {
          select: { books: true }
        }
      }
    })

    if (!author) {
      return NextResponse.json(
        { error: 'Autor no encontrado' },
        { status: 404 }
      )
    }

    return NextResponse.json(author)
  } catch (error) {
    console.log(error)
    return NextResponse.json(
      { error: 'Error al obtener el autor' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, email, bio, nationality, birthYear } = body

    const existingAuthor = await prisma.author.findUnique({
      where: { id }
    })

    if (!existingAuthor) {
      return NextResponse.json(
        { error: 'Autor no encontrado' },
        { status: 404 }
      )
    }

    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        return NextResponse.json(
          { error: 'Email inválido' },
          { status: 400 }
        )
      }
    }

    const updatedAuthor = await prisma.author.update({
      where: { id },
      data: {
        name: name !== undefined ? name : undefined,
        email: email !== undefined ? email : undefined,
        bio: bio !== undefined ? bio : undefined,
        nationality: nationality !== undefined ? nationality : undefined,
        birthYear: birthYear !== undefined ? (birthYear ? parseInt(birthYear) : null) : undefined,
      },
      include: {
        books: true
      }
    })

    return NextResponse.json(updatedAuthor)
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json(
        { error: 'El email ya está registrado por otro autor' },
        { status: 409 }
      )
    }

    console.log(error)
    return NextResponse.json(
      { error: 'Error al actualizar el autor' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existingAuthor = await prisma.author.findUnique({
      where: { id }
    })

    if (!existingAuthor) {
      return NextResponse.json(
        { error: 'Autor no encontrado' },
        { status: 404 }
      )
    }

    await prisma.author.delete({
      where: { id }
    })

    return NextResponse.json(
      { message: 'Autor eliminado correctamente' },
      { status: 200 }
    )
  } catch (error) {
    console.log(error)
    return NextResponse.json(
      { error: 'Error al eliminar el autor' },
      { status: 500 }
    )
  }
}
