/**
 * ROOT CONTROLLER — app.controller.ts
 * ════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IS A CONTROLLER?
 * A @Controller() class maps incoming HTTP requests to handler methods.
 * Each method decorated with @Get(), @Post(), @Patch(), @Delete(), etc.
 * becomes a route. The controller's job is ONLY to receive a request,
 * delegate to a service, and return the result — no business logic here.
 *
 * HOW IT FITS INTO THE LIFECYCLE:
 * Controllers run AFTER middleware, guards, interceptors (before-side), and
 * pipes have all passed. The return value flows back through interceptors
 * (after-side) before becoming the HTTP response.
 *
 * WHAT THIS FILE DOES:
 * Handles the root route GET "/" and returns a simple "Hello World!" string
 * from AppService. It is the default scaffold controller NestJS generates.
 * In a real app this might serve app metadata or redirect to docs.
 *
 * DEPENDENCY INJECTION:
 * `private readonly appService: AppService` in the constructor is resolved
 * by Nest's IoC container — AppService is declared in AppModule's providers
 * array, so Nest knows to inject the singleton instance here.
 */
import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
