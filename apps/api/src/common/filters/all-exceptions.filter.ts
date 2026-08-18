import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";

/**
 * Catch-all exception filter producing a consistent JSON error shape. HttpExceptions thrown by
 * Nest/nestjs-zod (e.g. ZodValidationException) pass their status/body through untouched;
 * anything unexpected is logged and reduced to a generic 500 so internals never leak to clients.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const body =
      exception instanceof HttpException ? exception.getResponse() : "Internal server error";

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const payload =
      typeof body === "string"
        ? { statusCode: status, message: body }
        : { statusCode: status, ...(body as Record<string, unknown>) };

    response.status(status).json({
      ...payload,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
