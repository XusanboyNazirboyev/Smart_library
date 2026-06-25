import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { BooksService } from './books.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/cur-user.decorator';
import { CreateBookDto } from './dto/create-books.dto';
import { UpdateBookDto } from './dto/update-books.dto';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MinioService } from '@/common/minio/minio.service';

@ApiTags('Books')
@Controller('books')
export class BooksController {
  constructor(
    private booksService: BooksService,
    private minioService: MinioService,
  ) {}

  @Get()
  // @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get all books',
  })
  @ApiResponse({
    status: 200,
    description: 'List of books',
  })
  async booksPage(
    @Query('search') search: string,
    @Res() res: Response,
    @CurrentUser() user: any,
  ) {
    const books = await this.booksService.findAll(search);
    return res.render('books/index', { books, user, search });
  }

  @Get('new')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  newBookPage(@Res() res: Response) {
    return res.render('books/new');
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get book by id',
  })
  @ApiBearerAuth()
  @ApiResponse({
    status: 200,
    description: 'Book details',
  })
  async detail(
    @Param('id') id: string,
    @Query('error') error: string,
    @Res() res: Response,
  ) {
    const book = await this.booksService.findOne(+id);

    return res.render('books/detail', {
      book,
      error,
    });
  }

  @Get(':id/edit')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async editBookPage(@Param('id') id: string, @Res() res: Response) {
    const book = await this.booksService.findOne(+id);
    return res.render('books/edit', { book });
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Update book',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateBookDto,
    @Res() res: Response,
  ) {
    await this.booksService.update(+id, dto);
    return res.redirect(`/books/${id}`);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete book',
  })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async delete(@Param('id') id: string, @Res() res: Response) {
    await this.booksService.delete(+id);
    return res.redirect('/books');
  }
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({
    summary: 'Create new Book',
  })
  @ApiBearerAuth()
  @ApiResponse({
    status: 201,
    description: 'Book created',
  })
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('coverImage'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
        },
        author: {
          type: 'string',
        },
        isbn: {
          type: 'string',
        },
        publishedYear: {
          type: 'number',
        },
        availableCopies: {
          type: 'number',
        },
        coverImage: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  async create(
    @Body() dto: CreateBookDto,
    @UploadedFile() file: Express.Multer.File,
    @Res() res: Response,
  ) {
    if (file) {
      const { url } = await this.minioService.upload(file);
      dto.coverImage = url;
    }
    await this.booksService.create(dto);
    return res.redirect('/users/admin/dashboard');
  }
}
