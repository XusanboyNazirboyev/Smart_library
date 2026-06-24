import { Controller, Post, Get, Param, Res, UseGuards, Req } from '@nestjs/common';
import type { Response } from 'express';
import { BorrowsService } from './borrows.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '@/common/decorators/cur-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Books')
@Controller('borrows')
@UseGuards(JwtAuthGuard)
export class BorrowsController {
  constructor(private borrowsService: BorrowsService) {}

  @Post(':bookId')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Borrow book',
  })
  @UseGuards(JwtAuthGuard)
  async borrowBook(
    @Param('bookId') bookId: string,
    @Req() req: any,
    @Res() res: Response,
  ) {
    await this.borrowsService.borrowBook(req.user.id, +bookId);
    return res.redirect(`/books/${bookId}?message=Book borrowed successfully`);
  }

  @Post(':id/return')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Return borrowed book',
  })
  async returnBook(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Res() res: Response,
  ) {
    await this.borrowsService.returnBook(user.id, +id);
    return res.redirect('/borrows/my?message=Book returned successfully');
  }

  @Get('my')
  async myBorrows(@CurrentUser() user: any, @Res() res: Response) {
    const borrows = await this.borrowsService.myBorrows(user.id);
    return res.render('borrows/my', { borrows });
  }

  @Get('all')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  async allBorrows(@Res() res: Response) {
    const borrows = await this.borrowsService.allBorrows();
    return res.render('borrows/all', { borrows });
  }
}
