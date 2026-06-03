/**
 * INTERFACE — current-user-payload.interface.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS AN INTERFACE IN NESTJS?
 * TypeScript interfaces define the shape of data at compile time only —
 * they are erased at runtime and produce no JavaScript output. They are
 * ideal for describing the structure of objects that flow through the app
 * without adding any runtime overhead.
 *
 * INTERFACE vs. DTO CLASS:
 *   Interface  — pure TypeScript type, compile-time only, no validators.
 *                Use for internal shapes (service params, return types).
 *   DTO class  — compiled to JavaScript, can carry class-validator decorators
 *                (@IsString, @IsEmail) that ValidationPipe enforces at runtime.
 *                Use for incoming request bodies and params.
 *
 * WHAT THIS FILE DOES:
 * Describes the shape of the user payload that FakeAuthGuard attaches to
 * request.user. It is the "contract" between:
 *   - FakeAuthGuard (writes request.user: CurrentUserPayload)
 *   - @CurrentUser() decorator (reads and returns CurrentUserPayload)
 *   - TasksController handlers (receive CurrentUserPayload via @CurrentUser())
 *
 * In a real app this would include JWT claims like sub, iat, exp, or scopes.
 */
export interface CurrentUserPayload {
  id: string;
  email: string;
  role: 'user' | 'admin';
}
