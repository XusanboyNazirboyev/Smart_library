import { Injectable } from '@nestjs/common';
import { InjectBot, Start, Command, On, Ctx, Update } from 'nestjs-telegraf';
import { Context, Telegraf } from 'telegraf';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '@/modules/mail/mail.service';

interface BotContext extends Context {
  session?: { waitingForEmail?: boolean };
}

type Step = 'email' | 'otp';

@Update()
@Injectable()
export class TelegramService {
  // chatId → { step, email }
  private sessions = new Map<number, { step: Step; email?: string }>();

  constructor(
    @InjectBot() private bot: Telegraf<BotContext>,
    private prisma: PrismaService,
    private mailService: MailService,
  ) {}

  @Start()
  async onStart(@Ctx() ctx: BotContext): Promise<void> {
    const chatId = ctx.chat!.id;

    // Allaqachon bog'langanmi?
    const existing = await this.prisma.user.findFirst({
      where: { telegramId: String(chatId) },
    });

    if (existing) {
      await ctx.reply(
        `✅ Hisob allaqachon bog'langan!\n\n` +
          `Salom, ${existing.fullName}!\n\n` +
          `📚 /myborrow — kitoblaringiz\n` +
          `${existing.role === 'ADMIN' ? '👥 /users — barcha userlar' : ''}`,
      );
      return;
    }

    this.sessions.set(chatId, { step: 'email' });
    await ctx.reply(
      `👋 Salom! Smart Library botiga xush kelibsiz!\n\n` +
        `Hisobingizni bog'lash uchun emailingizni yuboring:`,
    );
  }

  @Command('myborrow')
  async onMyBorrow(@Ctx() ctx: BotContext): Promise<void> {
    const chatId = ctx.chat!.id;

    const user = await this.prisma.user.findFirst({
      where: { telegramId: String(chatId) },
    });

    if (!user) {
      await ctx.reply("❌ Hisob bog'lanmagan. /start bosing.");
      return;
    }

    const borrows = await this.prisma.borrow.findMany({
      where: { userId: user.id, returnedAt: null },
      include: { book: true },
    });

    if (!borrows.length) {
      await ctx.reply("📚 Hozirda borrowed kitob yo'q.");
      return;
    }

    const text = borrows
      .map((b, i) => `${i + 1}. 📖 ${b.book.title} — ${b.book.author}`)
      .join('\n');

    await ctx.reply(`📋 Sizning kitoblaringiz:\n\n${text}`);
  }

  @Command('users')
  async onUsers(@Ctx() ctx: BotContext): Promise<void> {
    const chatId = ctx.chat!.id;

    const admin = await this.prisma.user.findFirst({
      where: { telegramId: String(chatId), role: 'ADMIN' },
    });

    if (!admin) {
      await ctx.reply("❌ Sizda admin huquqi yo'q.");
      return;
    }

    const users = await this.prisma.user.findMany({
      where: { role: 'MEMBER' },
      select: { id: true, fullName: true, email: true, isActive: true },
    });

    if (!users.length) {
      await ctx.reply("👥 Hech qanday user yo'q.");
      return;
    }

    const text = users
      .map(
        (u) =>
          `👤 ${u.fullName} — ${u.email} — ${u.isActive ? '✅ Active' : '❌ Inactive'}`,
      )
      .join('\n');

    await ctx.reply(`👥 Barcha userlar:\n\n${text}`);
  }

  @On('text')
  async onText(@Ctx() ctx: BotContext): Promise<void> {
    const chatId = ctx.chat!.id;
    const text = (ctx.message as any).text;

    // Command bo'lsa o'tkazib yuboramiz
    if (text.startsWith('/')) return;

    const session = this.sessions.get(chatId);
    if (!session) return;

    // --- EMAIL BOSQICHI ---
    if (session.step === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(text)) {
        await ctx.reply("❌ Email noto'g'ri. Qayta yuboring:");
        return;
      }

      const user = await this.prisma.user.findUnique({
        where: { email: text },
      });

      if (!user) {
        await ctx.reply('❌ Bu email bilan foydalanuvchi topilmadi.');
        return;
      }

      if (!user.isActive) {
        await ctx.reply('❌ Hisob aktivlanmagan.');
        return;
      }

      if (user.telegramId) {
        await ctx.reply(
          "❌ Bu hisob allaqachon boshqa Telegram ga bog'langan.",
        );
        return;
      }

      // OTP yaratish
      const otp = Math.floor(100000 + Math.random() * 900000).toString();

      // DBga saqlash
      await this.prisma.user.update({
        where: { id: user.id },
        data: { telegramOtp: otp },
      });

      // Emailga yuborish
      await this.mailService.sendTelegramOtp(text, otp);

      // Session yangilash
      this.sessions.set(chatId, { step: 'otp', email: text });

      await ctx.reply(
        `📧 ${text} emailiga 6 raqamli kod yuborildi.\n\n` + `Kodni kiriting:`,
      );
      return;
    }

    // --- OTP BOSQICHI ---
    if (session.step === 'otp') {
      const user = await this.prisma.user.findUnique({
        where: { email: session.email },
      });

      if (!user) {
        await ctx.reply('❌ Xatolik. /start dan qayta boshlang.');
        this.sessions.delete(chatId);
        return;
      }

      if (user.telegramOtp !== text) {
        await ctx.reply("❌ Kod noto'g'ri. Qayta kiriting:");
        return;
      }

      // Bog'lash
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          telegramId: String(chatId),
          telegramOtp: null,
        },
      });

      this.sessions.delete(chatId);

      await ctx.reply(
        `✅ Hisob muvaffaqiyatli bog'landi!\n\n` +
          `Salom, ${user.fullName}!\n\n` +
          `📚 /myborrow — kitoblaringiz\n` +
          `${user.role === 'ADMIN' ? '👥 /users — barcha userlar' : ''}`,
      );
    }
  }
}
