import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let messages: string[] = ['An unexpected server error occurred'];

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        messages = [body];
      } else if (typeof body === 'object' && body !== null && 'message' in body) {
        const rawMessage = (body as { message: string | string[] }).message;
        messages = Array.isArray(rawMessage) ? rawMessage : [rawMessage];
      }
      if (statusCode === HttpStatus.TOO_MANY_REQUESTS) {
        // Same text as the Spring API's rate limiter.
        messages = ['Too many requests. Try again later.'];
      }
    } else {
      this.logger.error(`Unhandled exception on ${request.url}`, (exception as Error)?.stack);
    }

    response.status(statusCode).json({
      statusCode,
      messages,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
