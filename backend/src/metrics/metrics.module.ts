import { Module } from '@nestjs/common';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { prometheusConfig } from '../config/prometheus.config';
import { MetricsInterceptor } from '../interceptors/metrics.interceptor';
import { MetricsMiddleware } from '../middlewares/metrics.middleware';
import { MetricsService } from './metrics.service';
import { MetricsController } from './metrics.controller';

@Module({
  imports: [PrometheusModule.register(prometheusConfig)],
  providers: [MetricsService, MetricsInterceptor, MetricsMiddleware],
  exports: [
    PrometheusModule,
    MetricsService,
    MetricsInterceptor,
    MetricsMiddleware,
  ],
  controllers: [MetricsController],
})
export class MetricsModule {}
