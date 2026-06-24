import { MailerService } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';

@Injectable()
export class MailService {
  constructor(private mailerService: MailerService) {}

  async sendActivationEmail(email: string, token: string) {
    try {
      const url = `http://localhost:4000/auth/activate?token=${token}`;
      await this.mailerService.sendMail({
        to: email,
        subject: 'Welcome to Smart Library! Please activate your account.',
        html: `<p>Click <a href="${url}">here</a> to activate your account.</p>`,
      });
      console.log('Email muvaffaqiyatli yuborildi');
    } catch (error) {
      console.error('Email yuborishda xatolik:', error);
    }
  }

  async sendTelegramOtp(email: string, otp: string) {
    await this.mailerService.sendMail({
      to: email,
      subject: 'Smart Library — Telegram linking OTP',
      html: `
      <h2>Telegram Linking Code</h2>
      <p>Your OTP code: <strong style="font-size:24px">${otp}</strong></p>
      <p>This code expires in 5 minutes.</p>
    `,
    });
  }
}
