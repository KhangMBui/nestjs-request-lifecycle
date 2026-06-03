/**
 * FEATURE MODULE — tasks.module.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A FEATURE MODULE?
 * A feature module groups all the code for one vertical slice of the app —
 * its controller, services, DTOs, pipes, etc. — into a single cohesive unit.
 * This makes the feature easy to understand, test, and eventually extract
 * into a separate microservice if needed.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * AppModule imports TasksModule, so NestJS registers TasksController as a
 * route handler and TasksService as an injectable provider during startup.
 * TasksService is scoped to this module — no other module can inject it
 * unless TasksModule exports it.
 *
 * WHAT THIS FILE DOES:
 * Declares the Tasks feature:
 *   controllers: [TasksController] — registers CRUD routes under /tasks
 *   providers:   [TasksService]    — in-memory task store, singleton scope
 *
 * No imports needed here because TasksService has no external dependencies.
 * No exports needed because no other module needs to inject TasksService.
 *
 * ENCAPSULATION RULE:
 * Providers are private to their module by default. If TasksService needed
 * to be used in another module (e.g. a StatsModule), you would add:
 *   exports: [TasksService]
 * and import TasksModule in StatsModule.
 */
import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  controllers: [TasksController],
  providers: [TasksService],
})
export class TasksModule {}
