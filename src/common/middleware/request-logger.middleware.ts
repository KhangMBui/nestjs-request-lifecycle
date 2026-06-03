/**
 * MIDDLEWARE — request-logger.middleware.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS MIDDLEWARE?
 * Middleware is a function that runs BEFORE the route handler and has access
 * to the raw Express Request, Response, and next() function. It is identical
 * in concept to Express middleware. Middleware can modify request/response
 * objects, end the request cycle, or call next() to pass control along.
 *
 * NestMiddleware wraps Express middleware in a class so it can be injected
 * via NestJS's DI system (note the @Injectable() decorator).
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 *   ★ Middleware → Guard → Interceptor → Pipe → Controller
 *   Middleware is the FIRST thing that runs — even before guards.
 *   It cannot access route metadata (no Reflector), so it cannot skip routes.
 *
 * WHAT THIS FILE DOES:
 * RequestLoggerMiddleware logs a one-line summary for every request:
 *   [GET] /tasks/status/OPEN - 200 - 12ms
 *
 * It uses response.on('finish', ...) rather than logging immediately so
 * it can include the final HTTP status code and total duration. The "finish"
 * event fires after the response is fully flushed to the client.
 *
 * REGISTRATION:
 * Applied in AppModule.configure():
 *   consumer.apply(RequestLoggerMiddleware).forRoutes('*')
 * forRoutes('*') means every route in the app receives this middleware.
 * You can restrict it to specific routes or controllers:
 *   consumer.apply(RequestLoggerMiddleware).forRoutes(TasksController)
 */
import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger(RequestLoggerMiddleware.name);

  use(request: Request, response: Response, next: NextFunction) {
    const { method, originalUrl } = request;

    const startTime = Date.now();

    response.on('finish', () => {
      const duration = Date.now() - startTime;

      const { statusCode } = response;

      this.logger.log(
        `[${method}] ${originalUrl} - ${statusCode} - ${duration}ms`,
      );
    });

    next();
  }
}
