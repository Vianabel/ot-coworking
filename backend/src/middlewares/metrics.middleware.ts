import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { MetricsService } from '../metrics/metrics.service';
import { Counter, register } from 'prom-client';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  private requestCounter: Counter;

  constructor(private readonly metricsService: MetricsService) {
    // Проверяем, зарегистрирована ли метрика
    const existing = register.getSingleMetric(
      'coworking_http_requests_total',
    ) as Counter<string> | undefined;
    this.requestCounter =
      existing ??
      new Counter({
        name: 'coworking_http_requests_total',
        help: 'Total HTTP requests',
        labelNames: ['method', 'route', 'status', 'user_agent'],
      });
  }

  use(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();
    const userAgent = req.headers['user-agent'] || 'unknown';

    res.on('finish', () => {
      const duration = Date.now() - start;
      const route = req.route?.path || req.path;
      const user = req.user as any;
      const userRole = user?.role || 'anonymous';

      this.requestCounter.inc({
        method: req.method,
        route,
        status: res.statusCode.toString(),
        user_agent: this.normalizeUserAgent(userAgent),
      });

      // при необходимости можно обновлять другие метрики
      // например, время ответа или активные соединения
    });

    next();
  }

  private normalizeUserAgent(userAgent: string): string {
    if (!userAgent) return 'unknown';

    if (userAgent.includes('Chrome')) return 'chrome';
    if (userAgent.includes('Firefox')) return 'firefox';
    if (userAgent.includes('Safari')) return 'safari';
    if (userAgent.includes('Postman')) return 'postman';
    if (userAgent.includes('curl')) return 'curl';
    if (userAgent.includes('Insomnia')) return 'insomnia';

    return 'other';
  }
}
