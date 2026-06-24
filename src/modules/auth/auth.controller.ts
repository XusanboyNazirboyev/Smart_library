import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Get('register')
  registerPage(@Query('message') message: string, @Res() res: Response) {
    return res.render('auth/register', { message, hideNavbar: true });
  }

  @Get('login')
  loginPage(@Query('message') message: string, @Res() res: Response) {
    return res.render('auth/login', { message, hideNavbar: true });
  }

  @ApiOperation({ summary: 'Register new user' })
  @Post('register')
  @ApiOperation({
    summary: 'Register user',
  })
  @ApiResponse({
    status: 201,
    description: 'User registered',
  })
  register(@Body() dto: RegisterDto, @Res() res: Response) {
    return this.authService.register(dto, res);
  }

  @Get('activate')
  activate(@Query('token') token: string, @Res() res: Response) {
    return this.authService.activate(token, res);
  }

  @ApiOperation({ summary: 'Login' })
  @Post('login')
  @ApiOperation({
    summary: 'Login user',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns access token',
  })
  login(@Body() dto: LoginDto, @Res() res: Response) {
    return this.authService.login(dto, res);
  }

  @Post('refresh')
  refresh(@Req() req: Request, @Res() res: Response) {
    return this.authService.refresh(req, res);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  logout(@Res() res: Response) {
    return this.authService.logout(res);
  }
}
