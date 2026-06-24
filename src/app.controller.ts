import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';

@Controller()
export class AppController {
  @Get('/')
  index(@Res() res: Response) {
    return res.render('index', {
      hideNavbar: true,
      isHome: true,
    });
  }
}
