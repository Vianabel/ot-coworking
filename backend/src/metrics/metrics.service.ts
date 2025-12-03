import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  Counter,
  Histogram,
  Gauge,
  Registry,
  collectDefaultMetrics,
} from 'prom-client';

export interface OperationMetrics {
  entity: string;
  operation: string;
  status: 'success' | 'error' | 'warning';
  userRole?: string;
  duration?: number;
}

@Injectable()
export class MetricsService implements OnModuleInit {
  private registry = new Registry();

  // ========== УНИВЕРСАЛЬНЫЕ МЕТРИКИ ==========

  // Метрики для всех сущностей
  public entityOperations = new Counter({
    name: 'coworking_entity_operations_total',
    help: 'Total operations on all entities',
    labelNames: ['entity', 'operation', 'status', 'user_role'],
    registers: [this.registry],
  });

  // Время выполнения операций по сущностям
  public entityOperationDuration = new Histogram({
    name: 'coworking_entity_operation_duration_seconds',
    help: 'Entity operation duration in seconds',
    labelNames: ['entity', 'operation', 'status'],
    buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
    registers: [this.registry],
  });

  // Активность пользователей
  public userActivities = new Counter({
    name: 'coworking_user_activities_total',
    help: 'Total user activities by type',
    labelNames: ['entity', 'operation', 'user_role', 'action_type'],
    registers: [this.registry],
  });

  // ========== ТЕХНИЧЕСКИЕ МЕТРИКИ ==========

  public httpRequestDuration = new Histogram({
    name: 'coworking_http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status', 'user_role'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
    registers: [this.registry],
  });

  public databaseQueryDuration = new Histogram({
    name: 'coworking_database_query_duration_seconds',
    help: 'Database query duration in seconds',
    labelNames: ['operation', 'table', 'entity', 'success'],
    buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
    registers: [this.registry],
  });

  // ========== БИЗНЕС-МЕТРИКИ ДЛЯ КОНКРЕТНЫХ СУЩНОСТЕЙ ==========

  // Метрики для категорий
  public categoryMetrics = new Counter({
    name: 'coworking_category_metrics_total',
    help: 'Category specific metrics',
    labelNames: ['operation', 'status', 'user_role', 'name_length'],
    registers: [this.registry],
  });

  // Метрики для коворкингов
  public coworkingMetrics = new Counter({
    name: 'coworking_coworking_metrics_total',
    help: 'Coworking specific metrics',
    labelNames: ['operation', 'status', 'user_role', 'capacity'],
    registers: [this.registry],
  });

  // Метрики для платежей
  public paymentMetrics = new Counter({
    name: 'coworking_payment_metrics_total',
    help: 'Payment specific metrics',
    labelNames: ['operation', 'status', 'user_role', 'amount_range', 'gateway'],
    registers: [this.registry],
  });

  // Метрики для пользователей
  public userMetrics = new Counter({
    name: 'coworking_user_metrics_total',
    help: 'User specific metrics',
    labelNames: ['operation', 'status', 'user_role', 'action'],
    registers: [this.registry],
  });

  // ========== СИСТЕМНЫЕ МЕТРИКИ ==========

  public memoryUsage = new Gauge({
    name: 'coworking_memory_usage_bytes',
    help: 'Memory usage in bytes',
    labelNames: ['type'],
    registers: [this.registry],
  });

  public errorsTotal = new Counter({
    name: 'coworking_errors_total',
    help: 'Total number of errors',
    labelNames: ['entity', 'operation', 'error_type', 'user_role'],
    registers: [this.registry],
  });

  // ========== ХЕЛПЕРЫ ==========

  private operationTimers = new Map<string, number>();

  constructor() {
    collectDefaultMetrics({ register: this.registry });
  }

  onModuleInit() {
    this.startResourceMonitoring();
  }

  private startResourceMonitoring() {
    setInterval(() => {
      const memory = process.memoryUsage();
      this.memoryUsage.set({ type: 'heap_total' }, memory.heapTotal);
      this.memoryUsage.set({ type: 'heap_used' }, memory.heapUsed);
      this.memoryUsage.set({ type: 'heap_rss' }, memory.rss);
      this.memoryUsage.set({ type: 'external' }, memory.external);
    }, 15000);
  }

  // ========== ОСНОВНЫЕ МЕТОДЫ ДЛЯ СЕРВИСОВ ==========

  /**
   * Универсальный метод для отслеживания операций
   */
  async trackOperation<T>(
    entity: string,
    operation: string,
    userRole: string,
    action: () => Promise<T>,
  ): Promise<T> {
    const startTime = Date.now();

    try {
      const result = await action();
      const duration = Date.now() - startTime;

      // Записываем универсальные метрики
      this.entityOperations.inc({
        entity,
        operation,
        status: 'success',
        user_role: userRole,
      });

      this.entityOperationDuration.observe(
        { entity, operation, status: 'success' },
        duration / 1000,
      );

      this.userActivities.inc({
        entity,
        operation,
        user_role: userRole,
        action_type: 'completed',
      });

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;

      this.entityOperations.inc({
        entity,
        operation,
        status: 'error',
        user_role: userRole,
      });

      this.entityOperationDuration.observe(
        { entity, operation, status: 'error' },
        duration / 1000,
      );

      this.userActivities.inc({
        entity,
        operation,
        user_role: userRole,
        action_type: 'failed',
      });

      this.recordError(
        entity,
        operation,
        error.constructor?.name || 'UnknownError',
        userRole,
      );

      throw error;
    }
  }

  /**
   * Метод для специфичных метрик категорий
   */
  recordCategoryOperation(
    operation: string,
    status: 'success' | 'error',
    userRole: string,
    additionalLabels?: Record<string, string>,
  ) {
    const labels = {
      operation,
      status,
      user_role: userRole,
      ...additionalLabels,
    };

    this.categoryMetrics.inc(labels);
  }

  /**
   * Метод для специфичных метрик коворкингов
   */
  recordCoworkingOperation(
    operation: string,
    status: 'success' | 'error',
    userRole: string,
    additionalLabels?: Record<string, string>,
  ) {
    const labels = {
      operation,
      status,
      user_role: userRole,
      ...additionalLabels,
    };

    this.coworkingMetrics.inc(labels);
  }

  /**
   * Метод для специфичных метрик платежей
   */
  recordPaymentOperation(
    operation: string,
    status: 'success' | 'error',
    userRole: string,
    additionalLabels?: Record<string, string>,
  ) {
    const labels = {
      operation,
      status,
      user_role: userRole,
      ...additionalLabels,
    };

    this.paymentMetrics.inc(labels);
  }

  /**
   * Метод для запросов к БД
   */
  async trackDatabaseQuery<T>(
    entity: string,
    operation: string,
    table: string,
    query: () => Promise<T>,
  ): Promise<T> {
    const startTime = Date.now();

    try {
      const result = await query();
      const duration = Date.now() - startTime;

      this.databaseQueryDuration.observe(
        {
          operation,
          table,
          entity,
          success: 'true',
        },
        duration / 1000,
      );

      return result;
    } catch (error) {
      const duration = Date.now() - startTime;

      this.databaseQueryDuration.observe(
        {
          operation,
          table,
          entity,
          success: 'false',
        },
        duration / 1000,
      );

      this.recordError(
        entity,
        operation,
        error.constructor?.name || 'UnknownError',
        'system',
      );

      throw error;
    }
  }

  // ========== СУЩЕСТВУЮЩИЕ МЕТОДЫ ==========

  recordHttpRequest(
    method: string,
    route: string,
    status: number,
    duration: number,
    userRole?: string,
  ) {
    this.httpRequestDuration.observe(
      {
        method,
        route: this.normalizeRoute(route),
        status: status.toString(),
        user_role: userRole || 'anonymous',
      },
      duration / 1000,
    );
  }

  recordError(
    entity: string,
    operation: string,
    errorType: string,
    userRole?: string,
  ) {
    this.errorsTotal.inc({
      entity,
      operation,
      error_type: errorType,
      user_role: userRole || 'anonymous',
    });
  }

  // ========== ВСПОМОГАТЕЛЬНЫЕ МЕТОДЫ ==========

  private normalizeRoute(route: string): string {
    if (!route) return 'unknown';

    return route
      .replace(/\/\d+/g, '/:id')
      .replace(/\/[a-fA-F0-9-]{36}/g, '/:uuid')
      .replace(/\/[^/]+\/[^/]+\/[^/]+/g, '/:param/:param/:param')
      .replace(/\/[^/]+\/[^/]+/g, '/:param/:param')
      .replace(/\/[^/]+/g, '/:param');
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  async getMetricsAsJson(): Promise<any> {
    return this.registry.getMetricsAsJSON();
  }
}
