/**
 * INTERCEPTOR — response.interceptor.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS AN INTERCEPTOR?
 * An interceptor implements NestInterceptor and wraps the route handler
 * execution using RxJS Observables. It can run logic BEFORE and AFTER the
 * handler, transform the result, catch errors, or add timing/logging.
 *
 * The key method is intercept(context, next):
 *   - Code before `next.handle()` runs before the handler (like "pre-middleware").
 *   - `next.handle()` returns an Observable of the handler's return value.
 *   - `.pipe(map(...))` on that Observable transforms the response after the handler.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 *   Guard → ★ Interceptor (before) → Pipe → Controller → ★ Interceptor (after)
 *
 * WHAT THIS FILE DOES:
 * ResponseInterceptor wraps every SUCCESSFUL response in a consistent
 * envelope shape so API consumers always get the same structure:
 *   {
 *     success: true,
 *     statusCode: 200,
 *     path: "/tasks",
 *     method: "GET",
 *     timestamp: "2024-01-01T00:00:00.000Z",
 *     data: <original handler return value>
 *   }
 *
 * This only runs on the happy path. Exceptions bypass the interceptor's
 * map() operator and are caught by the exception filter instead.
 *
 * GENERIC TYPE PARAMETERS:
 * NestInterceptor<T, R> — T is the handler's output type, R is the
 * interceptor's output type. Here T → ApiSuccessResponse<T>.
 *
 * GLOBAL REGISTRATION:
 * Registered via app.useGlobalInterceptors() in main.ts.
 * Because it is not DI-aware (registered outside a module), it cannot inject
 * other providers. For DI-aware global interceptors, use APP_INTERCEPTOR token.
 */
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request, Response } from 'express';

export interface ApiSuccessResponse<T> {
  success: boolean;
  statusCode: number;
  path: string;
  method: string;
  timestamp: string;
  data: T;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiSuccessResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiSuccessResponse<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    return next.handle().pipe(
      map((data: T) => ({
        success: true,
        statusCode: response.statusCode,
        path: request.url,
        method: request.method,
        timestamp: new Date().toISOString(),
        data,
      })),
    );
  }
}
