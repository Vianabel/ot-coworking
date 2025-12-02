import { Controller, Get } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

@Controller('health')
export class HealthController {
  constructor(private readonly pinoLogger: PinoLogger) {}

  @Get()
  check() {
    this.pinoLogger.info('Health check requested');
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
