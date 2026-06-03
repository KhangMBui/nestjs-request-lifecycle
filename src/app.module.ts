/**
 * ROOT MODULE — app.module.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A MODULE?
 * A @Module() class is NestJS's unit of organization. It tells the IoC
 * container which controllers, providers, and sub-modules belong together.
 * Every app has exactly one root module (AppModule) that NestFactory uses
 * as the entry point for building the dependency graph.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * Modules are resolved at application startup — before any HTTP request
 * arrives. NestJS scans all @Module() decorators recursively, instantiates
 * providers in dependency order, and then starts the HTTP server.
 *
 * WHAT THIS FILE DOES:
 * - Imports ConfigModule globally so ConfigService is available app-wide.
 * - Imports HealthModule and TasksModule as feature modules.
 * - Registers AppController (the root "/" route) and AppService.
 * - Registers HttpExceptionFilter as a GLOBAL exception filter using the
 *   APP_FILTER token — DI-aware, so the filter itself can inject services.
 * - Registers FakeAuthGuard as a GLOBAL guard using the APP_GUARD token.
 *   Every route is protected unless decorated with @Public().
 * - Applies RequestLoggerMiddleware to ALL routes via NestModule.configure().
 *
 * GLOBAL TOKENS (APP_GUARD, APP_FILTER, APP_INTERCEPTOR, APP_PIPE):
 * Using these special tokens in the providers array registers a class
 * globally AND keeps it DI-aware (it can inject other providers).
 * This is preferred over the bootstrap app.useGlobal*() methods when
 * the class needs dependency injection itself.
 */
import { APP_FILTER } from '@nestjs/core';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { HealthModule } from './health/health.module';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TasksModule } from './tasks/tasks.module';
import { APP_GUARD } from '@nestjs/core';
import { FakeAuthGuard } from './common/guards/fake-auth.guard';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HealthModule,
    TasksModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: FakeAuthGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
