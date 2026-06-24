import { Controller, Get, Post, Param, Res, UseGuards, Delete, Body, Put } from '@nestjs/common';
import type { Response } from 'express';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';import { CurrentUser } from '@/common/decorators/cur-user.decorator';
import { UpdateProfileDto } from './dto/update-user.dto';
;

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  async profilePage(@CurrentUser() user: any, @Res() res: Response) {
    const data = await this.usersService.findOne(user.id);
    return res.render('users/profile', { user: data });
  }

  @Get('admin/dashboard')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async adminDashboard(@CurrentUser() user: any, @Res() res: Response) {
    const users = await this.usersService.findAll();
    return res.render('admin/dashboard', { users, currentUser: user });
  }

  @Post('admin/:id/block')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async blockUser(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Res() res: Response,
  ) {
    await this.usersService.blockUser(+id, user.id);
    return res.redirect('/users/admin/dashboard');
  }

  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async deleteUser(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Res() res: Response,
  ) {
    await this.usersService.deleteUser(+id, user.id);
    return res.redirect('/users/admin/dashboard');
  }
  @Get('profile/edit')
  @UseGuards(JwtAuthGuard)
  async editProfilePage(@CurrentUser() user: any, @Res() res: Response) {
    const data = await this.usersService.findOne(user.id);
    return res.render('users/edit-profile', { user: data });
  }

  @Post('profile/edit')
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @CurrentUser() user: any,
    @Body() dto: UpdateProfileDto,
    @Res() res: Response,
  ) {
    await this.usersService.updateProfile(user.id, dto);
    return res.redirect('/users/profile?message=Profile updated');
  }

  @Post('admin/:id/activate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async activateUser(@Param('id') id: string, @Res() res: Response) {
    await this.usersService.activateUser(+id);
    return res.redirect('/users/admin/dashboard');
  }
}
