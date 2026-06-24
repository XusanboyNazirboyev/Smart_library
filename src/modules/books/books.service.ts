import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBookDto } from './dto/create-books.dto';
import { UpdateBookDto } from './dto/update-books.dto';
import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';

@Injectable()
export class BooksService {
  constructor(private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cache:Cache
  ) {}

  async findAll(search?: string) {
    const key = `books:${search || 'all'}`
    const cached = await this.cache.get(key)
    if(cached){
      return cached
    }
    const books = this.prisma.book.findMany({
      where: search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { author: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
    });
    await this.cache.set(key,books)
    return books
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({ where: { id } });
    if (!book) throw new NotFoundException('Book not found');
    return book;
  }

  async create(dto: CreateBookDto) {
    const exists = await this.prisma.book.findUnique({
      where: { isbn: dto.isbn },
    });
    if (exists) throw new BadRequestException('ISBN already exists');

    const book = this.prisma.book.create({ data: dto });
    await this.cache.del('books:all')
    return book
  }

  async update(id: number, dto: UpdateBookDto) {
    await this.findOne(id);
    const book = this.prisma.book.update({ where: { id }, data: dto });
    await this.cache.del('books:all');
    return book;
  }

  async delete(id: number) {
    await this.findOne(id);
    await this.prisma.book.delete({ where: { id } });
    await this.cache.del('books:all')
  }
}
