import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.['accessToken'],
      ]),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_ACCESS_SECRET')!,
    });
  }

  async validate(payload: any) {
    console.log('JWT PAYLOAD:', payload); // <--- BU YERDA NIMA CHIQYAPTI?

    // Agar payload.id yoki payload.sub bo'lmasa, uni aniqlash kerak
    if (!payload) return null;

    // Shu yerda qaytargan obyektimiz request.user ga yoziladi
    return { id: payload.sub || payload.id, role: payload.role };
  }
}
