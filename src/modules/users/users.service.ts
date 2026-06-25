import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-user.dto';
import bcrypt from 'bcrypt'
@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany({
      where: {
        role: { not: 'ADMIN' },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async blockUser(id: number, adminId: number) {
    if (id === adminId)
      throw new BadRequestException("You can't block yourself");
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
    });
  }
  async updateProfile(id: number, dto: UpdateProfileDto) {
    const data: any = {};

    if (dto.fullName) data.fullName = dto.fullName;
    if (dto.newPassword) data.password = await bcrypt.hash(dto.newPassword, 10);

    return this.prisma.user.update({ where: { id }, data });
  }
  async deleteUser(id: number, adminId: number) {
    if (id === adminId)
      throw new BadRequestException("You can't delete yourself");

    await this.prisma.borrow.deleteMany({ where: { userId: id } });

    return this.prisma.user.delete({ where: { id } });
  }

  async activateUser(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.prisma.user.update({
      where: { id },
      data: { isActive: true },
    });
  }
}
