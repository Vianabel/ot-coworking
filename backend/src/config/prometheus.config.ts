import { PrometheusOptions } from '@willsoto/nestjs-prometheus';

export const prometheusConfig: PrometheusOptions = {
  defaultLabels: {
    service: 'coworking-api',
    environment: process.env.NODE_ENV || 'development',
    version: process.env.APP_VERSION || '1.0.0',
  },
  defaultMetrics: {
    enabled: true,
    config: {
      // Сбор стандартных метрик Node.js
      gcDurationBuckets: [0.001, 0.01, 0.1, 1, 2, 5], // Бакеты для GC
    },
  },
  path: '/metrics', // Эндпоинт для получения метрик
  customMetricPrefix: 'coworking_', // Префикс для кастомных метрик
};
