/**
 * CUSTOM PARAMETER DECORATOR — current-user.decorator.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A CUSTOM PARAM DECORATOR?
 * NestJS ships built-in param decorators like @Body(), @Param(), @Query().
 * createParamDecorator() lets you build your own. The factory function
 * receives (data, ExecutionContext) and returns whatever you want injected
 * into the route handler parameter.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * Param decorators run during the pipe/parameter-extraction phase, just
 * before the controller method body executes. They have read-only access
 * to the request — they extract data, not transform the request itself.
 *
 * WHAT THIS FILE DOES:
 * @CurrentUser() reads request.user (set by FakeAuthGuard) and returns
 * either the full CurrentUserPayload object or a single field:
 *
 *   findAll(@CurrentUser() user: CurrentUserPayload)
 *   → user = { id: 'user-1', email: 'khang@example.com', role: 'user' }
 *
 *   findAll(@CurrentUser('id') userId: string)
 *   → userId = 'user-1'
 *
 * The `data` parameter is whatever you pass inside the decorator parens.
 * If omitted (no argument), data is undefined and the full user is returned.
 *
 * DEPENDENCY ON GUARD:
 * This decorator assumes FakeAuthGuard has already run and populated
 * request.user. If used on a @Public() route (guard skipped), request.user
 * will be undefined — plan accordingly.
 */
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CurrentUserPayload } from '../interfaces/current-user-payload.interface';
import { AuthenticatedRequest } from '../types/authenticated-request.type';

/**
 * Get and return metadata of user
 */
export const CurrentUser = createParamDecorator(
  (
    data: keyof CurrentUserPayload | undefined,
    ctx: ExecutionContext,
  ): CurrentUserPayload | CurrentUserPayload[keyof CurrentUserPayload] => {
    // Gets the HTTP request
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();

    // Read the user
    const user = request.user as CurrentUserPayload;

    // Return whole user or one field of the user (data)
    return data ? user?.[data] : user;
  },
);
