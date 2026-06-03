/**
 * ROOT SERVICE — app.service.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A SERVICE / PROVIDER?
 * Any class decorated with @Injectable() is a "provider" — it can be
 * registered in a module's providers array and injected into other classes.
 * Services are where business logic lives. Controllers delegate to services;
 * services contain the logic and can themselves inject repositories or other
 * services.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * Services are instantiated once (DEFAULT scope = singleton) when the module
 * boots. They sit behind the controller in the request lifecycle:
 *   Guard → Interceptor → Pipe → Controller → Service → response
 *
 * WHAT THIS FILE DOES:
 * AppService is the root service paired with AppController. It returns a
 * hard-coded "Hello World!" string for the GET "/" route. In a real app
 * this would contain application-level logic (e.g. version info, feature
 * flags) rather than feature-specific business logic.
 *
 * SCOPE NOTE:
 * @Injectable() with no arguments defaults to Scope.DEFAULT (singleton).
 * There is one AppService instance for the entire app lifetime, shared by
 * every request. This is correct here because the service has no per-request
 * state.
 */
import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }
}
