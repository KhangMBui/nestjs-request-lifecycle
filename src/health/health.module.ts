/**
 * HEALTH FEATURE MODULE — health.module.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A FEATURE MODULE?
 * See tasks.module.ts for a full explanation. This is another feature module,
 * demonstrating how third-party NestJS library modules are composed into your
 * own feature module via the imports array.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * AppModule imports HealthModule. NestJS registers HealthController's routes
 * (/health) and makes TerminusModule's exported providers (HealthCheckService,
 * MemoryHealthIndicator, etc.) available for injection into HealthController.
 *
 * WHAT THIS FILE DOES:
 * Sets up the /health endpoint using @nestjs/terminus — a first-party NestJS
 * health-check library.
 *
 * KEY IMPORTS:
 *   TerminusModule — provides HealthCheckService and health indicator classes
 *                    (MemoryHealthIndicator, TypeOrmHealthIndicator, etc.).
 *                    Exported by TerminusModule, so HealthController can inject them.
 *
 *   HttpModule     — from @nestjs/axios. Provides HttpService (an Axios wrapper).
 *                    Included here in case you want to add an HTTP ping health check:
 *                      () => this.http.pingCheck('external-api', 'https://...')
 *                    Not actively used in the controller yet.
 *
 * NO PROVIDERS ARRAY:
 * HealthController needs HealthCheckService and MemoryHealthIndicator, but
 * these are provided and exported by TerminusModule — not by this module.
 * That is why providers: [] is commented out; there is nothing to register here.
 */
import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [TerminusModule, HttpModule],
  controllers: [HealthController],
  // providers: [],
})
export class HealthModule {}
