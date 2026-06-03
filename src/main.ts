/**
 * NESTJS ENTRY POINT — main.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * NestFactory.create(AppModule) builds the entire IoC container: it scans
 * every @Module() decorator, resolves all provider dependency graphs, wires
 * up controllers, and returns an INestApplication instance ready to listen.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * REQUEST LIFECYCLE — this app, in NestJS execution order
 * ────────────────────────────────────────────────────────────────────────────
 *
 *   HTTP Request arrives
 *         │
 *         ▼
 *   ┌─────────────────────────────────────────────────────────────────────┐
 *   │  MIDDLEWARE — RequestLoggerMiddleware                                │
 *   │  Express-style fn(req, res, next). Runs first, before guards.       │
 *   │  This app: attaches a "finish" listener to log method/path/status.  │
 *   │  Registered in: AppModule.configure() → consumer.forRoutes('*')     │
 *   └─────────────────────────────────────────────────────────────────────┘
 *         │
 *         ▼
 *   ┌─────────────────────────────────────────────────────────────────────┐
 *   │  GUARD — FakeAuthGuard (global via APP_GUARD in AppModule)          │
 *   │  canActivate() returns true/false (or throws) to allow/block.       │
 *   │  This app: requires "Authorization: Bearer khang-token" header.     │
 *   │  Routes with @Public() skip the guard (Reflector metadata check).   │
 *   └─────────────────────────────────────────────────────────────────────┘
 *         │
 *         ▼
 *   ┌─────────────────────────────────────────────────────────────────────┐
 *   │  INTERCEPTOR (before) — ResponseInterceptor (global)                │
 *   │  Wraps execution: the code before next.handle() runs here.          │
 *   │  Registered via: app.useGlobalInterceptors() below.                 │
 *   └─────────────────────────────────────────────────────────────────────┘
 *         │
 *         ▼
 *   ┌─────────────────────────────────────────────────────────────────────┐
 *   │  PIPE — ValidationPipe (global) + ParseTaskStatusPipe (per-param)   │
 *   │  Validates/transforms @Body, @Param, @Query before the handler.     │
 *   │  whitelist:true strips unknown DTO fields.                          │
 *   │  forbidNonWhitelisted:true throws if extra fields are sent.         │
 *   │  transform:true auto-coerces plain objects into DTO class instances. │
 *   │  Registered via: app.useGlobalPipes() below.                        │
 *   └─────────────────────────────────────────────────────────────────────┘
 *         │
 *         ▼
 *   ┌─────────────────────────────────────────────────────────────────────┐
 *   │  CONTROLLER ROUTE HANDLER                                           │
 *   │  e.g. TasksController.create(), HealthController.check()            │
 *   │  @CurrentUser() param decorator reads request.user set by the guard.│
 *   └─────────────────────────────────────────────────────────────────────┘
 *         │
 *         ▼
 *   ┌─────────────────────────────────────────────────────────────────────┐
 *   │  SERVICE — TasksService (business logic, no database)               │
 *   │  Operates on a private Task[] array stored in memory.               │
 *   │  Data is lost on every server restart (no persistence layer here).  │
 *   └─────────────────────────────────────────────────────────────────────┘
 *         │
 *         ▼
 *   ┌─────────────────────────────────────────────────────────────────────┐
 *   │  INTERCEPTOR (after) — ResponseInterceptor                          │
 *   │  next.handle().pipe(map(data => envelope)) runs here after handler. │
 *   │  Wraps every success in: { success, statusCode, path, method,       │
 *   │  timestamp, data }                                                  │
 *   └─────────────────────────────────────────────────────────────────────┘
 *         │
 *         ▼
 *   HTTP Response sent ──────────────────────────────────── (happy path)
 *
 *         ╔═══════════════════════════════════════════════════════════════╗
 *         ║  EXCEPTION FILTER — HttpExceptionFilter                      ║
 *         ║  Only invoked when any step above throws an exception.        ║
 *         ║  @Catch() (no args) catches everything — HttpException and    ║
 *         ║  unexpected errors alike.                                     ║
 *         ║  Returns: { success:false, statusCode, path, method,          ║
 *         ║             timestamp, message, error }                       ║
 *         ║  Registered twice: APP_FILTER (DI-aware, in AppModule) AND    ║
 *         ║  app.useGlobalFilters() here. The APP_FILTER version runs and ║
 *         ║  DI injection works inside it; the bootstrap registration is  ║
 *         ║  redundant but harmless.                                      ║
 *         ╚═══════════════════════════════════════════════════════════════╝
 *
 * ────────────────────────────────────────────────────────────────────────────
 * DEPENDENCY INJECTION (DI) & MODULE SYSTEM
 * ────────────────────────────────────────────────────────────────────────────
 *
 * NestJS uses an IoC (Inversion of Control) container. You declare WHAT you
 * need via constructor types; Nest resolves HOW to build and inject it.
 *
 *   @Module({ providers: [TasksService] })   ← registers TasksService
 *   class TasksController {
 *     constructor(private svc: TasksService) {}  ← Nest injects the instance
 *   }
 *
 * Module metadata fields:
 *   imports   — other modules whose exported providers you can inject here.
 *   exports   — providers this module exposes to modules that import it.
 *   providers — services/guards/pipes etc., visible inside this module only
 *               (unless exported). Resolved by the DI container.
 *   controllers — route-handling classes bound to this module's scope.
 *
 * Provider scopes (set via @Injectable({ scope: Scope.X })):
 *
 *   DEFAULT (singleton) — ONE instance shared for the entire app lifetime.
 *                         All services in this app use this scope.
 *                         Best for stateless utilities and shared caches.
 *
 *   REQUEST             — new instance created per HTTP request, destroyed
 *                         after the response is sent. Use when you need
 *                         per-request isolation (e.g. tenant ID, trace ID).
 *                         NOTE: makes the entire injection chain request-scoped.
 *
 *   TRANSIENT           — new instance for every consumer that injects it.
 *                         No sharing at all. Useful for stateful helpers
 *                         that must not be shared across injection sites.
 *
 * ConfigModule.forRoot({ isGlobal: true }) makes ConfigService available
 * everywhere without importing ConfigModule in every feature module.
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { HttpExceptionFilter } from './filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(new ResponseInterceptor());

  app.useGlobalFilters(new HttpExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('Nest Flow API')
    .setDescription('Task management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
