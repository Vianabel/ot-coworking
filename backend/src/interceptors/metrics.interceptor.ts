import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';
import { MetricsService } from '../metrics/metrics.service';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(
    private readonly metricsService: MetricsService,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(MetricsInterceptor.name);
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse();
    const startTime = Date.now();

    const user = request.user as any;
    const userRole = user?.role || 'anonymous';
    const method = request.method;
    const route = request.route?.path || request.path;

    // Логируем начало запроса
    this.logger.debug(
      {
        method,
        route,
        userRole,
        userAgent: request.headers['user-agent'],
      },
      'HTTP request started',
    );

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          const statusCode = response.statusCode;

          // Записываем метрику HTTP запроса
          this.metricsService.recordHttpRequest(
            method,
            route,
            statusCode,
            duration,
            userRole,
          );

          this.logger.debug(
            {
              method,
              route,
              statusCode,
              duration,
              userRole,
            },
            'HTTP request completed',
          );
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          const statusCode = error.status || 500;

          // Записываем метрику HTTP запроса с ошибкой
          this.metricsService.recordHttpRequest(
            method,
            route,
            statusCode,
            duration,
            userRole,
          );

          // Записываем метрику ошибки
          const errorType = error.constructor.name;
          this.metricsService.recordError(
            errorType,
            'http',
            `${method} ${route}`,
            userRole,
          );

          this.logger.error(
            {
              method,
              route,
              statusCode,
              duration,
              error: error.message,
              errorType,
              userRole,
            },
            'HTTP request failed',
          );
        },
      }),
    );
  }
}
