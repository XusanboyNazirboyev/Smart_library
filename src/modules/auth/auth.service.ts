import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { PrismaService } from '@/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { LoginDto } from './dto/login.dto';
import { Request, Response } from 'express';
import { MailService } from '../mail/mail.service';
@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}
  async onModuleInit() {
    await this.seedAdmin();
  }
  private async seedAdmin() {
    const existing = await this.prisma.user.findUnique({
      where: { email: 'admin@gmail.com' },
    });

    if (!existing) {
      const password = await bcrypt.hash('123456', 10);
      await this.prisma.user.create({
        data: {
          fullName: 'Admin',
          email: 'admin@gmail.com',
          password,
          role: 'ADMIN',
          isActive: true,
        },
      });
      console.log('Admin created ✅');
    }
  }

  async register(dto: RegisterDto, res: Response) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      return res.redirect('/auth/register?message=Email already registered');
    }
    const hashed = await this.hashPass(dto.password);
    const activationToken = uuidv4();
    console.log('emaiillll',dto.email)
    console.log('emaiillll', dto.password);
    await this.prisma.user.create({
      data: {
        fullName: dto.fullName,
        email: dto.email,
        password: hashed,
        activationToken,
      },
    });
    // const activationUrl = `http://localhost:4000/auth/activate?token=${activationToken}`;
    // console.log('🔗 Activation URL:', activationUrl);

    await this.mailService.sendActivationEmail(dto.email, activationToken);
    return res.redirect('/auth/login?message=Check your email to activate');
  }

  async activate(token: string, res: Response) {
    const user = await this.prisma.user.findFirst({
      where: { activationToken: token },
    });
    if (!user) throw new BadRequestException('Invalid activation token');

    await this.prisma.user.update({
      where: { id: user.id },
      data: { isActive: true, activationToken: null },
    });

    return res.redirect('/auth/login?message=Account activated! Please login');
  }

  async login(dto: LoginDto, res: Response) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() }, 
    });

    if (!user) {
      return res.redirect('/auth/login?message=User not found');
    }

    if (!user.isActive) {
      return res.redirect('/auth/login?message=Account not activated');
    }

    const match = await bcrypt.compare(dto.password, user.password);
    if (!match) {
      return res.redirect('/auth/login?message=Invalid password');
    }

    const payload = { id: user.id, role: user.role };
    const accessToken = await this.generateAccessToken(payload);
    const refreshToken = await this.generateRefreshToken(payload);

    this.setTokenCookies(res, accessToken, refreshToken);

    if (user.role === 'ADMIN') {
      return res.redirect('/users/admin/dashboard');
    }
    return res.redirect('/books');
  }

  async forgotPassword() {}

  async resetPassword() {}

  async refresh(req: Request, res: Response) {
    const token = req.cookies?.['refreshToken'];
    if (!token) throw new UnauthorizedException('No refresh token');

    let decoded: { sub: number; role: string };
    try {
      decoded = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token invalid');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: decoded.sub },
    });
    if (!user) throw new NotFoundException('User not found');

    const accessToken = await this.generateAccessToken({
      id: user.id,
      role: user.role,
    });

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      maxAge: 15 * 60 * 1000,
    });

    return res.redirect('back');
  }
  

  async logout(res: Response) {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    return res.redirect('/auth/login');
  }

  private async hashPass(pass: string) {
    const hashPass = await bcrypt.hash(pass, 10);
    return hashPass;
  }

  private async comparePass(orgPass: string, hashedPass: string) {
    const isSame = await bcrypt.compare(orgPass, hashedPass);
    return isSame;
  }

  private setTokenCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ) {
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      maxAge: 15 * 60 * 1000,
    });
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private async generateAccessToken(payload: { id: number; role: string }) {
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get('JWT_ACCESS_TIME'),
    });
  }

  private async generateRefreshToken(payload: { id: number; role: string }) {
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get('JWT_REFRESH_TIME'),
    });
  }
}
