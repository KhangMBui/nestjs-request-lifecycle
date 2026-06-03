/**
 * METADATA DECORATOR — public.decorator.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A METADATA DECORATOR?
 * SetMetadata(key, value) attaches arbitrary metadata to a route handler
 * method or a controller class using the Reflect Metadata API. This metadata
 * can be read later by guards, interceptors, or pipes via Reflector.
 *
 * This is a common pattern for "opt-out" feature flags on routes, such as:
 *   @Public()     — skip authentication
 *   @Roles('admin') — restrict to a specific role
 *   @Throttle(10) — override rate limiting
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * @Public() is just a label — it does nothing on its own. The FakeAuthGuard
 * reads it via Reflector.getAllAndOverride(IS_PUBLIC_KEY, [...]) and decides
 * to skip authentication when the label is present.
 *
 * WHAT THIS FILE DOES:
 * Defines IS_PUBLIC_KEY = 'isPublic' (the metadata key) and exports the
 * @Public() decorator factory that calls SetMetadata(IS_PUBLIC_KEY, true).
 *
 * Usage in a controller:
 *   @Public()
 *   @Get()
 *   check() { ... }   ← FakeAuthGuard will return true without checking token
 *
 * The IS_PUBLIC_KEY constant is exported separately so the guard can import
 * the same string key without duplicating the literal.
 */
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
