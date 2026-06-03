/**
 * HEALTH CONTROLLER — health.controller.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A HEALTH CHECK ENDPOINT?
 * A /health endpoint reports whether the application is healthy enough to
 * serve traffic. Load balancers, Kubernetes liveness/readiness probes, and
 * uptime monitors poll this URL. Returning a non-2xx status or a slow
 * response signals that the instance should be taken out of rotation.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * Same lifecycle as any controller. Notable difference: this controller uses
 * @Public() to bypass FakeAuthGuard, so health checks work without a token.
 * This is important — a health checker should NEVER need to authenticate.
 *
 * WHAT THIS FILE DOES:
 * Exposes GET /health using @nestjs/terminus. The check() method runs a list
 * of health indicator functions in parallel and aggregates their results.
 *
 * HEALTH INDICATORS:
 *   memory.checkHeap('memory_heap', 150 * 1024 * 1024)
 *   → Fails if Node.js heap usage exceeds 150 MB. When the heap is that high,
 *     the process is likely about to crash from OOM errors.
 *
 *   // this.db.pingCheck('database') — commented out because this app has no DB.
 *   In a real app with TypeORM: inject TypeOrmHealthIndicator and uncomment.
 *
 * RESPONSE SHAPE (from @nestjs/terminus):
 *   {
 *     status: "ok",          // or "error"
 *     info: { memory_heap: { status: "up" } },
 *     error: {},
 *     details: { memory_heap: { status: "up" } }
 *   }
 *
 * KEY DECORATORS:
 *   @Public()       — skips FakeAuthGuard (defined in public.decorator.ts).
 *   @HealthCheck()  — terminus decorator that sets up error handling for the
 *                     health check response format.
 */
import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { Public } from 'src/common/decorators/public.decorator';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private memory: MemoryHealthIndicator,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024),
      // () => this.db.pingCheck('database'), // Once database is there
    ]);
  }
}
