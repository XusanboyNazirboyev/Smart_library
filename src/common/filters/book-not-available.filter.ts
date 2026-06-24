import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';
import { BookNotAvailableException } from '../exception/book-not-available.exception';

@Catch(BookNotAvailableException)
export class BookNotAvailableFilter implements ExceptionFilter {
  catch(exception: BookNotAvailableException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();

    response.status(status).json({
      success: false,
      message: exception.message,
      timestamp: new Date().toISOString(),
    });
  }
}
