import { Controller, Get, Res, UseInterceptors } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Response } from 'express';
import { MetricsService } from './metrics.service';
import { MetricsInterceptor } from '../interceptors/metrics.interceptor';

@ApiExcludeController() // Исключаем из Swagger документации
@Controller()
@UseInterceptors(MetricsInterceptor) // Автоматический сбор метрик для этого контроллера
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get('/metrics')
  async getMetrics(@Res() res: Response) {
    try {
      const metrics = await this.metricsService.getMetrics();

      res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
      res.send(metrics);
    } catch (error) {
      res.status(500).send('Error collecting metrics');
    }
  }

  @Get('/metrics/json')
  async getMetricsJson(@Res() res: Response) {
    try {
      const metrics = await this.metricsService.getMetricsAsJson();
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ error: 'Error collecting metrics' });
    }
  }
}
