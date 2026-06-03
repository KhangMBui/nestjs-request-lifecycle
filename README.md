# NestJS Request Lifecycle — A Learning Reference

This is a learning project (`nest-flow-practice`) that demonstrates the complete NestJS request lifecycle in a small task-management API. Use the app as a concrete anchor while reading the theory below.

---

## Table of Contents

1. [The Full Request Lifecycle](#1-the-full-request-lifecycle)
2. [Modules & the DI Container](#2-modules--the-di-container)
3. [Middleware](#3-middleware)
4. [Guards](#4-guards)
5. [Interceptors](#5-interceptors)
6. [Pipes](#6-pipes)
7. [Controllers](#7-controllers)
8. [Services & Providers](#8-services--providers)
9. [Exception Filters](#9-exception-filters)
10. [Custom Decorators](#10-custom-decorators)
11. [DTOs, Interfaces & Enums](#11-dtos-interfaces--enums)
12. [Provider Scope](#12-provider-scope)
13. [Global Registration Patterns](#13-global-registration-patterns)
14. [Running This App](#14-running-this-app)

---

## 1. The Full Request Lifecycle

This is the single most important diagram to internalize. Every HTTP request passes through these layers in this exact order.

```
  HTTP Request
       │
       ▼
┌──────────────────────────────────────────────────────────────────┐
│  MIDDLEWARE                                                       │
│  Runs first. Express-style fn(req, res, next).                    │
│  Can read/modify req & res, or short-circuit by not calling next. │
│  Cannot access NestJS route metadata (no Reflector).             │
│                                                                   │
│  This app:  RequestLoggerMiddleware → logs [METHOD] /path ms      │
└──────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────┐
│  GUARDS                                                           │
│  canActivate() → true (continue) | false (403) | throw (4xx).    │
│  Purpose: authentication & authorization only.                    │
│  Can read route metadata via Reflector.                           │
│                                                                   │
│  This app:  FakeAuthGuard → checks "Bearer khang-token" header.   │
│             Routes with @Public() bypass the guard entirely.      │
└──────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────┐
│  INTERCEPTORS  (before — "pre-controller" side)                   │
│  next.handle() wraps the controller call.                         │
│  Code before next.handle() runs here.                             │
│                                                                   │
│  This app:  ResponseInterceptor sets up the map() transform.      │
└──────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────┐
│  PIPES                                                            │
│  Run per-parameter, not on the whole request.                     │
│  Transform and/or validate @Body, @Param, @Query values.          │
│  Throw BadRequestException (400) to reject invalid input.         │
│                                                                   │
│  This app:  ValidationPipe (global) validates DTO classes.        │
│             ParseTaskStatusPipe validates :status URL param.      │
└──────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────┐
│  CONTROLLER  route handler method executes                        │
│  Extracts inputs (already validated/transformed by pipes).        │
│  Calls service. Returns result.                                   │
│                                                                   │
│  This app:  TasksController, HealthController, AppController      │
└──────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────┐
│  SERVICE  (and data layer beneath it)                             │
│  Business logic. Calls repositories, external APIs, etc.          │
│                                                                   │
│  This app:  TasksService — operates on an in-memory Task[] array. │
│             (No database; data resets on every server restart.)   │
└──────────────────────────────────────────────────────────────────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────────┐
│  INTERCEPTORS  (after — "post-controller" side)                   │
│  next.handle().pipe(map(data => ...)) executes here.              │
│                                                                   │
│  This app:  ResponseInterceptor wraps every success response in:  │
│             { success, statusCode, path, method, timestamp, data } │
└──────────────────────────────────────────────────────────────────┘
       │
       ▼
  HTTP Response  ──────────────────────────────────── (happy path)

  ╔════════════════════════════════════════════════════════════════╗
  ║  EXCEPTION FILTERS  — only if an exception was thrown above    ║
  ║  Catch exceptions, format the error response.                  ║
  ║  Bypass the interceptor's map() — run directly to response.    ║
  ║                                                                ║
  ║  This app:  HttpExceptionFilter → catches everything (@Catch()) ║
  ║             { success:false, statusCode, path, message, error } ║
  ╚════════════════════════════════════════════════════════════════╝
```

### Key rules to remember

| Layer | Can it short-circuit? | Can it read route metadata? | Runs on exceptions? |
|---|---|---|---|
| Middleware | Yes (don't call `next`) | No | No |
| Guard | Yes (return `false` or throw) | Yes (Reflector) | No |
| Interceptor | Yes (don't call `next.handle()`) | Yes (Reflector) | No (unless using `catchError`) |
| Pipe | Yes (throw) | No | No |
| Exception Filter | — | No | **Only on exceptions** |

---

## 2. Modules & the DI Container

### What is a Module?

A `@Module()` class is the unit of organization in NestJS. It tells the IoC (Inversion of Control) container which controllers, providers, and sub-modules belong together.

```
AppModule (root)
├── imports: [ConfigModule, HealthModule, TasksModule]
├── controllers: [AppController]
└── providers: [AppService, HttpExceptionFilter (via APP_FILTER), FakeAuthGuard (via APP_GUARD)]
    │
    ├── HealthModule
    │   ├── imports: [TerminusModule, HttpModule]
    │   └── controllers: [HealthController]
    │
    └── TasksModule
        ├── controllers: [TasksController]
        └── providers: [TasksService]
```

### Module metadata fields

```typescript
@Module({
  imports: [],     // Other modules whose EXPORTED providers you need here.
  controllers: [], // Route handlers scoped to this module.
  providers: [],   // Services, guards, pipes, etc. — private by default.
  exports: [],     // Providers this module shares with importing modules.
})
```

### Provider visibility rule

Providers are **private to their module** by default. If `TasksService` needed to be used in a hypothetical `StatsModule`, you would:

```typescript
// tasks.module.ts
@Module({ providers: [TasksService], exports: [TasksService] })

// stats.module.ts
@Module({ imports: [TasksModule], providers: [StatsService] })
// StatsService can now inject TasksService
```

### How Dependency Injection works

You declare **what** you need; NestJS resolves **how** to build it.

```typescript
// 1. Register the provider in a module
@Module({ providers: [TasksService] })

// 2. Declare it as a constructor dependency
@Injectable()
class TasksController {
  constructor(private readonly taskService: TasksService) {}
  //                          ^^^^^^^^^^^
  // NestJS sees this type, looks it up in the container,
  // and injects the singleton instance automatically.
}
```

Under the hood NestJS uses TypeScript's `emitDecoratorMetadata` to read the constructor parameter types at runtime, then resolves them from the container.

---

## 3. Middleware

### What it is

Middleware is an Express-style function `(req, res, next) => void`. It runs **before everything else** — before guards, interceptors, and pipes. NestJS wraps it in a class via `NestMiddleware` so it can participate in DI.

```typescript
@Injectable()
export class MyMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // do something with req/res
    next(); // MUST call next() or the request hangs
  }
}
```

### Registration

Middleware is registered in the module class, not in the `@Module()` decorator:

```typescript
@Module({...})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(MyMiddleware)
      .forRoutes('*');             // all routes
      // .forRoutes('tasks');      // only /tasks routes
      // .forRoutes(TasksController); // only routes in a specific controller
      // .exclude('health');       // all routes except /health
  }
}
```

### What middleware CAN and CANNOT do

- **Can**: read and modify `req`/`res`, log, attach data to `req`, short-circuit by not calling `next()`.
- **Cannot**: access route metadata set by decorators (`@Public()`, `@Roles()`) — that requires a Guard + Reflector.

### This app

`RequestLoggerMiddleware` listens to `response.on('finish', ...)` so it can log the final status code and total duration after the response is flushed to the client.

---

## 4. Guards

### What it is

A Guard implements `CanActivate`. Its **only job** is to decide whether a request is allowed to proceed. It returns `true` (allow), `false` (reject with 403 Forbidden), or throws an exception.

```typescript
@Injectable()
export class MyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean | Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    return isAuthenticated(request); // your logic here
  }
}
```

### ExecutionContext

`ExecutionContext` is an abstraction that works across HTTP, WebSockets, and gRPC. For HTTP:

```typescript
const request  = context.switchToHttp().getRequest<Request>();
const response = context.switchToHttp().getResponse<Response>();
const handler  = context.getHandler();   // the route method function
const cls      = context.getClass();     // the controller class
```

### Reflector — reading route metadata

Guards are the main consumer of `Reflector`. It reads metadata attached by decorators like `@SetMetadata()`.

```typescript
constructor(private reflector: Reflector) {}

canActivate(context: ExecutionContext) {
  // getAllAndOverride: method metadata takes priority over class metadata
  const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
    context.getHandler(),
    context.getClass(),
  ]);
  if (isPublic) return true;
  // ... auth logic
}
```

### This app

`FakeAuthGuard` simulates JWT auth with a hard-coded token. It is registered globally via `APP_GUARD` in `AppModule`, so every route is protected unless it has `@Public()`.

---

## 5. Interceptors

### What it is

An Interceptor implements `NestInterceptor` and uses RxJS Observables to wrap the route handler execution. This gives it access to **both the before and after sides** of the handler.

```typescript
@Injectable()
export class TimingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const start = Date.now();                      // ← BEFORE handler

    return next.handle().pipe(                     // handler executes here
      tap(() => console.log(`${Date.now() - start}ms`)) // ← AFTER handler
    );
  }
}
```

### What you can do

| Side | Common uses |
|---|---|
| Before `next.handle()` | Logging, auth checks, caching lookups, request mutation |
| After (`.pipe(...)`) | Response transformation, logging duration, response caching |
| Error path (`.pipe(catchError(...))`) | Error transformation, retries |

### This app

`ResponseInterceptor` uses `.pipe(map(data => envelope))` to wrap every successful response:

```
Controller returns:  [{ id: '1', title: 'Buy groceries', ... }]

After interceptor:   {
                       success: true,
                       statusCode: 200,
                       path: "/tasks",
                       method: "GET",
                       timestamp: "2024-01-01T00:00:00.000Z",
                       data: [{ id: '1', title: 'Buy groceries', ... }]
                     }
```

Exceptions thrown anywhere in the lifecycle **skip** the interceptor's `map()` and go directly to the exception filter.

---

## 6. Pipes

### What it is

A Pipe implements `PipeTransform`. It runs on **individual parameters** — `@Body()`, `@Param()`, `@Query()` — just before the controller method receives them. Pipes serve two purposes:

1. **Transformation** — convert the raw value into the desired type.
   - `"123"` (URL string) → `123` (number)
   - `"open"` → `"OPEN"` (normalise case)

2. **Validation** — throw if the value is unacceptable.
   - Throw `BadRequestException` if a DTO field fails `@IsString()`.
   - Throw `BadRequestException` if a URL param is not a valid enum value.

```typescript
export class ParseIntPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const val = parseInt(value, 10);
    if (isNaN(val)) throw new BadRequestException('Expected a number');
    return val;
  }
}
```

### ValidationPipe — the most important built-in pipe

`ValidationPipe` works with `class-validator` decorators on DTO classes. It reflects on the class metadata at runtime and validates the incoming body automatically.

```typescript
// Configured globally in main.ts:
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,            // strips unknown fields
  forbidNonWhitelisted: true, // throws 400 instead of silently stripping
  transform: true,            // converts plain object → DTO class instance
}));
```

### Pipe scope

Pipes can be applied globally, per-controller, per-handler, or **per-parameter**:

```typescript
// Per-parameter: only runs on this one @Param
@Get('status/:status')
findByStatus(@Param('status', ParseTaskStatusPipe) status: TaskStatus) { ... }
```

### This app

`ParseTaskStatusPipe` validates that the `:status` URL segment is a valid `TaskStatus` enum value and normalizes it to uppercase before the handler receives it.

---

## 7. Controllers

### What it is

A `@Controller()` class maps HTTP routes to handler methods. It is the entry point for a request inside NestJS (after the lifecycle layers above). Controllers should be **thin** — no business logic, just extract input → call service → return result.

```typescript
@Controller('tasks')          // route prefix
export class TasksController {
  constructor(private readonly taskService: TasksService) {}

  @Get(':id')                 // HTTP verb + sub-path
  findOne(
    @Param('id') id: string,  // URL param
    @Body() dto: CreateTaskDto,     // request body (validated by ValidationPipe)
    @Query('sort') sort: string,    // query string ?sort=asc
    @CurrentUser() user: CurrentUserPayload,  // custom param decorator
  ) {
    return this.taskService.findOne(id, user.id);
  }
}
```

### Route matching order matters

NestJS registers routes in declaration order. More specific routes must come before parametric ones:

```typescript
// CORRECT — specific before parametric
@Get('status/:status')   // matches /tasks/status/OPEN
@Get(':id')              // matches /tasks/abc-123

// WRONG — :id would capture "status" before the specific route is tried
@Get(':id')
@Get('status/:status')
```

### Swagger decorators

```typescript
@ApiTags('tasks')        // groups routes in the Swagger UI
@ApiBearerAuth()         // shows the padlock icon (auth required)
@ApiOperation({ summary: 'Get all tasks' })  // documents a single route
```

---

## 8. Services & Providers

### What a Provider is

Any class decorated with `@Injectable()` is a provider — it can be registered in a module and injected elsewhere. "Provider" is the generic term; "service" is a provider that contains business logic.

```typescript
@Injectable()
export class TasksService {
  private tasks: Task[] = []; // in-memory store (no DB in this app)

  findAll(userId: string): Task[] {
    return this.tasks.filter(t => t.userId === userId);
  }
}
```

### Services vs. Controllers

| | Controller | Service |
|---|---|---|
| Knows about HTTP? | Yes (`@Get`, `@Body`, `@Param`) | No — pure TypeScript |
| Contains business logic? | No — delegates to service | Yes |
| Testable without HTTP? | Hard | Easy — just call methods |
| Throws HTTP exceptions? | Rarely | Yes (`NotFoundException`, etc.) |

### Injecting services

A service can inject other services or even framework utilities:

```typescript
@Injectable()
export class TasksService {
  constructor(
    private readonly configService: ConfigService, // from @nestjs/config
    private readonly otherService: OtherService,
  ) {}
}
```

### No repository layer in this app

A real production app typically adds a **Repository** layer between the service and the database:

```
Controller → Service → Repository → Database (TypeORM / Prisma / Mongoose)
```

In this app, `TasksService` IS the repository — it holds the `Task[]` array directly. That is fine for learning NestJS concepts without database boilerplate.

---

## 9. Exception Filters

### What it is

An Exception Filter implements `ExceptionFilter` and is the **last resort** when an exception propagates up through the lifecycle without being caught. It decides the final HTTP response when something goes wrong.

```typescript
@Catch(HttpException)           // catches only HttpException and subclasses
export class HttpFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx     = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request  = ctx.getRequest<Request>();

    response.status(exception.getStatus()).json({
      statusCode: exception.getStatus(),
      message: exception.message,
      path: request.url,
    });
  }
}
```

### @Catch() argument

```typescript
@Catch()               // catch EVERYTHING — HttpException and unknown errors
@Catch(HttpException)  // catch only HttpException (and subclasses like NotFoundException)
@Catch(NotFoundException, ForbiddenException) // catch specific exceptions
```

### Built-in HTTP exceptions

NestJS ships named exception classes that map to HTTP status codes:

```typescript
throw new BadRequestException('Validation failed');    // 400
throw new UnauthorizedException('Missing token');      // 401
throw new ForbiddenException('Insufficient role');     // 403
throw new NotFoundException(`Task ${id} not found`);  // 404
throw new ConflictException('Email already taken');    // 409
throw new InternalServerErrorException();              // 500
```

### Exception filter vs. interceptor for errors

- **Interceptor** with `catchError()` — transform or retry observable-level errors. Runs before the filter.
- **Exception Filter** — last resort; builds the actual HTTP error response. Runs after the interceptor.

### This app

`HttpExceptionFilter` uses `@Catch()` (no args) to catch everything. It normalises the response into the same envelope shape as the success response, ensuring the API is consistent:

```json
{
  "success": false,
  "statusCode": 404,
  "path": "/tasks/xyz",
  "method": "GET",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "message": "Task with id \"xyz\" not found.",
  "error": "NOT_FOUND"
}
```

---

## 10. Custom Decorators

### Two kinds of custom decorators

**1. Metadata decorators** — attach data to a class or method for later reading by guards/interceptors via `Reflector`.

```typescript
export const Public = () => SetMetadata('isPublic', true);

// Used on a route:
@Public()
@Get('health')
check() { ... }

// Read in a guard:
const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
  context.getHandler(),
  context.getClass(),
]);
```

**2. Parameter decorators** — extract a value from the request and inject it into a handler parameter, exactly like `@Body()` or `@Param()`.

```typescript
export const CurrentUser = createParamDecorator(
  (data: keyof CurrentUserPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    return data ? user?.[data] : user;  // optionally pick one field
  },
);

// Usage:
findAll(@CurrentUser() user: CurrentUserPayload) { ... }
findAll(@CurrentUser('id') userId: string) { ... }
```

### The metadata + Reflector pattern

This is how NestJS handles opt-in/opt-out behavior on a per-route basis:

```
@SetMetadata('key', value)  →  stored in Reflect metadata on class/method
                            ↓
Reflector.getAllAndOverride  →  read in a guard, interceptor, or pipe
                            ↓
branching logic (skip auth, check role, etc.)
```

---

## 11. DTOs, Interfaces & Enums

### When to use each

| Type | Compiled to JS? | Validation decorators? | Primary use |
|---|---|---|---|
| `interface` | No | No | Internal type contracts (service params, return shapes) |
| `type` alias | No | No | Small type unions/augmentations |
| `class` (DTO) | **Yes** | **Yes** — via `class-validator` | Incoming request bodies and params |
| `enum` | **Yes** | Iterable at runtime | Finite named sets of values |

### DTO with class-validator

```typescript
export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  title: string;

  @IsString()
  @IsOptional()
  description?: string;
}
```

`ValidationPipe` uses `reflect-metadata` to see the class type, then uses `class-validator` to run the decorators at runtime.

### PartialType — the DRY shortcut for update DTOs

Instead of repeating all fields with `@IsOptional()`:

```typescript
// @nestjs/mapped-types
export class UpdateTaskDto extends PartialType(CreateTaskDto) {}
// All CreateTaskDto fields become optional automatically.
```

This app defines `UpdateTaskDto` explicitly to show the decorators for learning.

### String enums

```typescript
export enum TaskStatus {
  OPEN        = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE        = 'DONE',
}

// Runtime iteration (because enums compile to JS objects):
Object.values(TaskStatus) // → ['OPEN', 'IN_PROGRESS', 'DONE']

// Used for validation:
@IsEnum(TaskStatus)       // class-validator decorator on a DTO field
```

---

## 12. Provider Scope

By default every `@Injectable()` is a **singleton** — one instance shared across the entire app. You can change this:

```typescript
import { Injectable, Scope } from '@nestjs/common';

@Injectable({ scope: Scope.DEFAULT })   // one instance, lives forever
@Injectable({ scope: Scope.REQUEST })   // new instance per HTTP request
@Injectable({ scope: Scope.TRANSIENT }) // new instance per injection site
```

### DEFAULT (singleton)

- Created once at startup. Destroyed when the app shuts down.
- All services in this app use this scope.
- Best choice for stateless logic, shared caches, configuration readers.

### REQUEST

- A fresh instance is created when a request arrives and destroyed when the response is sent.
- Useful when you need per-request isolation: tenant context, request-scoped logger, trace IDs.
- **Important**: if a singleton service injects a request-scoped service, the singleton becomes request-scoped too — the scope "bubble" propagates up the injection chain.

### TRANSIENT

- A new instance is created for every consumer that asks for the provider.
- No sharing at all.
- Rarely needed — useful for stateful utilities that absolutely must not share state between injection sites.

---

## 13. Global Registration Patterns

There are two ways to register guards, pipes, interceptors, and filters globally.

### Option A — bootstrap (main.ts)

```typescript
app.useGlobalGuards(new MyGuard());
app.useGlobalPipes(new ValidationPipe());
app.useGlobalInterceptors(new ResponseInterceptor());
app.useGlobalFilters(new HttpExceptionFilter());
```

- Simple and explicit.
- **Cannot inject other providers** — the instance is created with `new`, outside the DI container.

### Option B — module providers with special tokens

```typescript
@Module({
  providers: [
    { provide: APP_GUARD,       useClass: FakeAuthGuard },
    { provide: APP_FILTER,      useClass: HttpExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_PIPE,        useClass: ValidationPipe },
  ],
})
```

- Registered globally AND DI-aware — the class can inject other providers in its constructor.
- Preferred for any global class that needs dependencies (e.g. a guard that needs `ConfigService`).

### This app uses both

`ValidationPipe`, `ResponseInterceptor`, and `HttpExceptionFilter` are registered via `app.useGlobal*()` in `main.ts`. `FakeAuthGuard` and `HttpExceptionFilter` are **also** registered via module tokens in `AppModule`. The module token registration is the more correct approach for production use.

---

## 14. Running This App

```bash
# Install dependencies
yarn install

# Development (watch mode)
yarn start:dev

# Production build
yarn build && yarn start:prod
```

Once running:
- **Swagger UI**: `http://localhost:3000/api`
- **Health check** (no auth needed): `GET http://localhost:3000/health`
- **Tasks API** (requires `Authorization: Bearer khang-token`):
  - `GET    /tasks`
  - `GET    /tasks/status/OPEN`
  - `GET    /tasks/:id`
  - `POST   /tasks`  — body: `{ "title": "Buy groceries", "description": "..." }`
  - `PATCH  /tasks/:id` — body: `{ "status": "DONE" }`
  - `DELETE /tasks/:id`

```bash
# Example request
curl http://localhost:3000/tasks \
  -H "Authorization: Bearer khang-token"
```
