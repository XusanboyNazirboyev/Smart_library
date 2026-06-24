import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BookNotAvailableException } from '@/common/exception/book-not-available.exception';

@Injectable()
export class BorrowsService {
  constructor(private prisma: PrismaService) {}

  async borrowBook(userId: number, bookId: number) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException('Book not found');
    if (book.availableCopies < 1)
      throw new BookNotAvailableException()

    const existing = await this.prisma.borrow.findFirst({
      where: { userId, bookId, returnedAt: null },
    });
    if (existing)
      throw new BadRequestException('You already borrowed this book');

    return this.prisma.$transaction(async (tx) => {
      const borrow = await tx.borrow.create({
        data: { userId, bookId },
      });

      await tx.book.update({
        where: { id: bookId },
        data: { availableCopies: { decrement: 1 } },
      });

      return borrow;
    });
  }

  async returnBook(userId: number, borrowId: number) {
    const borrow = await this.prisma.borrow.findUnique({
      where: { id: borrowId },
      include: { book: true },
    });

    if (!borrow) throw new NotFoundException('Borrow record not found');
    if (borrow.userId !== userId)
      throw new BadRequestException('This is not your borrow');
    if (borrow.returnedAt)
      throw new BadRequestException('Book already returned');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.borrow.update({
        where: { id: borrowId },
        data: { returnedAt: new Date() },
      });

      await tx.book.update({
        where: { id: borrow.bookId },
        data: { availableCopies: { increment: 1 } },
      });

      return updated;
    });
  }

  async myBorrows(userId: number) {
    return this.prisma.borrow.findMany({
      where: { userId },
      include: { book: true },
      orderBy: { borrowedAt: 'desc' },
    });
  }

  async allBorrows() {
    return this.prisma.borrow.findMany({
      include: {
        book: true,
        user: {
          select: { id: true, fullName: true, email: true },
        },
      },
      orderBy: { borrowedAt: 'desc' },
    });
  }
}
