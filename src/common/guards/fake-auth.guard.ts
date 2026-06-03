/**
 * GUARD — fake-auth.guard.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A GUARD?
 * A guard implements the CanActivate interface. Its single job is to decide
 * whether a request should be allowed to reach the route handler.
 * canActivate() returns true (allow), false (deny with 403 Forbidden), or
 * throws an exception (e.g. UnauthorizedException → 401).
 *
 * Guards run AFTER middleware but BEFORE interceptors and pipes in the
 * NestJS request lifecycle. They receive an ExecutionContext that provides
 * access to the raw HTTP request, response, and route metadata.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 *   Middleware → ★ Guard → Interceptor → Pipe → Controller
 *
 * WHAT THIS FILE DOES:
 * FakeAuthGuard is a stand-in for a real JWT/session guard. It:
 *   1. Uses Reflector to check whether the target route/controller has the
 *      "isPublic" metadata set by @Public(). If so, it bypasses auth entirely.
 *   2. Reads the "Authorization" header and validates the hard-coded token
 *      "khang-token" (no real JWT verification — for learning only).
 *   3. On success, attaches a fake CurrentUserPayload to request.user so
 *      downstream route handlers can access the current user via @CurrentUser().
 *
 * REFLECTOR:
 * Reflector is a NestJS utility that reads metadata attached to classes/methods
 * via @SetMetadata(). getAllAndOverride() checks both the route handler method
 * and the controller class, giving method-level metadata priority over class-level.
 *
 * GLOBAL REGISTRATION:
 * Registered via APP_GUARD in AppModule — applies to every route automatically.
 * Per-route opt-out is done with the @Public() decorator.
 */
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable } from 'rxjs';
import { CurrentUserPayload } from '../interfaces/current-user-payload.interface';
import { AuthenticatedRequest } from '../types/authenticated-request.type';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class FakeAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // Check whether the current route method or controller class has metadata called isPublic
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException('Missing Authorization header');
    }

    const [type, token] = authHeader.split(' ');

    if (type !== 'Bearer' || token !== 'khang-token') {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const fakeUser: CurrentUserPayload = {
      id: 'user-1',
      email: 'khang@example.com',
      role: 'user',
    };

    request.user = fakeUser;

    return true;
  }
}
