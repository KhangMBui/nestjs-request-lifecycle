/**
 * EXCEPTION FILTER — http-exception.filter.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS AN EXCEPTION FILTER?
 * An exception filter implements ExceptionFilter and catches exceptions thrown
 * anywhere in the request lifecycle (guards, pipes, interceptors, controllers,
 * services). It has the final word on what HTTP response is sent when
 * something goes wrong. Without a filter, NestJS uses its built-in default
 * which returns plain { statusCode, message, error } JSON.
 *
 * @Catch(HttpException) — catches only HttpException and its subclasses.
 * @Catch()              — catches ALL exceptions (used here).
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 *   Middleware → Guard → Interceptor → Pipe → Controller
 *   ↑ Any of these can throw ↓
 *   ★ Exception Filter — only runs when an exception propagates
 *
 * WHAT THIS FILE DOES:
 * HttpExceptionFilter catches every thrown exception and formats a
 * consistent error envelope matching the success envelope shape:
 *   {
 *     success: false,
 *     statusCode: 404,
 *     path: "/tasks/xyz",
 *     method: "GET",
 *     timestamp: "2024-01-01T00:00:00.000Z",
 *     message: "Task with id \"xyz\" not found.",
 *     error: "NOT_FOUND"
 *   }
 *
 * For HttpException subclasses (NotFoundException, UnauthorizedException, etc.)
 * it extracts the real status code and message. For unknown errors (runtime
 * crashes, null dereferences) it falls back to 500 INTERNAL_SERVER_ERROR.
 *
 * normalizeErrorBody() handles both string responses (older NestJS style) and
 * structured object responses (ValidationPipe style: { message: string[] }).
 *
 * DUAL REGISTRATION (see main.ts comment for full explanation):
 * This filter is registered in two places — APP_FILTER in AppModule (DI-aware)
 * AND app.useGlobalFilters() in main.ts. In practice only one is needed; the
 * APP_FILTER registration is the more correct approach for production use.
 */
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

type ErrorResponseBody = {
  message?: string | string[];
  error?: string;
  statusCode?: number;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    const errorBody = this.normalizeErrorBody(exceptionResponse, statusCode);

    response.status(statusCode).json({
      success: false,
      statusCode,
      path: request.url,
      method: request.method,
      timestamp: new Date().toISOString(),
      message: errorBody.message,
      error: errorBody.error,
    });
  }

  private normalizeErrorBody(
    exceptionResponse: string | object | null,
    statusCode: number,
  ): Required<Pick<ErrorResponseBody, 'message' | 'error'>> {
    if (typeof exceptionResponse === 'string') {
      return {
        message: exceptionResponse,
        error: this.getDefaultErrorName(statusCode),
      };
    }

    if (exceptionResponse && typeof exceptionResponse === 'object') {
      const body = exceptionResponse as ErrorResponseBody;

      return {
        message: body.message ?? this.getDefaultErrorMessage(statusCode),
        error: body.error ?? this.getDefaultErrorName(statusCode),
      };
    }

    return {
      message: this.getDefaultErrorMessage(statusCode),
      error: this.getDefaultErrorName(statusCode),
    };
  }

  private getDefaultErrorMessage(statusCode: HttpStatus): string {
    if (statusCode === HttpStatus.INTERNAL_SERVER_ERROR) {
      return 'Internal server error';
    }

    return 'Request failed';
  }

  private getDefaultErrorName(statusCode: HttpStatus): string {
    return HttpStatus[statusCode] ?? 'Error';
  }
}
