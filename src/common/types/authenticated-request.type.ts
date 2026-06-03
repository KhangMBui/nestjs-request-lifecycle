/**
 * TYPE AUGMENTATION — authenticated-request.type.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS TYPE AUGMENTATION?
 * Express's built-in Request type does not include a `user` field — it is
 * added at runtime by auth middleware/guards but TypeScript does not know
 * about it. AuthenticatedRequest extends Express's Request with `user?` so
 * TypeScript accepts request.user without type errors.
 *
 * WHY A TYPE ALIAS AND NOT DECLARATION MERGING?
 * You could also extend Express's namespace globally in a .d.ts file:
 *   declare namespace Express { interface Request { user?: CurrentUserPayload } }
 * The type-alias approach used here is more explicit — only code that imports
 * AuthenticatedRequest gets the extended type, making the contract visible.
 *
 * WHAT THIS FILE DOES:
 * Exports AuthenticatedRequest = Express Request + optional user field.
 * Used in:
 *   - FakeAuthGuard: context.switchToHttp().getRequest<AuthenticatedRequest>()
 *     so it can write request.user without a TS error.
 *   - @CurrentUser() decorator: reads request.user safely.
 *
 * The `user` field is optional (?:) because unauthenticated requests (routes
 * decorated with @Public()) will not have a user attached.
 */
import { CurrentUserPayload } from '../interfaces/current-user-payload.interface';
import { Request } from 'express';

export type AuthenticatedRequest = Request & {
  user?: CurrentUserPayload;
};
