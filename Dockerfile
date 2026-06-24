FROM node:20-alpine

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Faqat prisma papkasini copy qilamiz
COPY prisma ./prisma
COPY prisma.config.ts ./

RUN pnpm exec prisma generate

# Qolgan fayllarni copy qilamiz
COPY . .

RUN pnpm build

EXPOSE 4000

CMD ["sh", "-c", "pnpm exec prisma migrate deploy && npm run start:prod"]