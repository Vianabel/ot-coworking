import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  Counter,
  Histogram,
  Gauge,
  Registry,
  collectDefaultMetrics,
} from 'prom-client';

@Injectable()
export class MetricsService implements OnModuleInit {
  private registry = new Registry();

  // Бизнес-метрики
  public categoryOperations = new Counter({
    name: 'coworking_category_operations_total',
    help: 'Total operations on categories',
    labelNames: ['operation', 'status', 'user_role'],
    registers: [this.registry],
  });

  public userActivities = new Counter({
    name: 'coworking_user_activities_total',
    help: 'Total user activities',
    labelNames: ['action', 'resource', 'user_role'],
    registers: [this.registry],
  });

  // Метрики производительности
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
    labelNames: ['operation', 'table', 'success'],
    buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
    registers: [this.registry],
  });

  // Метрики ресурсов
  public memoryUsage = new Gauge({
    name: 'coworking_memory_usage_bytes',
    help: 'Memory usage in bytes',
    labelNames: ['type'],
    registers: [this.registry],
  });

  public activeConnections = new Gauge({
    name: 'coworking_active_connections_total',
    help: 'Total active connections',
    labelNames: ['type'],
    registers: [this.registry],
  });

  // Метрики ошибок
  public errorsTotal = new Counter({
    name: 'coworking_errors_total',
    help: 'Total number of errors',
    labelNames: ['type', 'service', 'method', 'user_role'],
    registers: [this.registry],
  });

  // Метрики бизнес-логики
  public coworkingBookings = new Counter({
    name: 'coworking_bookings_total',
    help: 'Total coworking bookings',
    labelNames: ['status', 'coworking_id', 'plan'],
    registers: [this.registry],
  });

  public paymentsProcessed = new Counter({
    name: 'coworking_payments_processed_total',
    help: 'Total payments processed',
    labelNames: ['status', 'gateway', 'amount_range'],
    registers: [this.registry],
  });

  constructor() {
    // Регистрируем кастомные метрики
    this.registerCustomMetrics();

    // Запускаем сбор системных метрик
    collectDefaultMetrics({ register: this.registry });
  }

  onModuleInit() {
    // Периодическое обновление метрик ресурсов
    this.startResourceMonitoring();
  }

  private registerCustomMetrics() {
    // Все метрики уже зарегистрированы через конструктор
  }

  private startResourceMonitoring() {
    setInterval(() => {
      const memory = process.memoryUsage();

      this.memoryUsage.set({ type: 'heap_total' }, memory.heapTotal);
      this.memoryUsage.set({ type: 'heap_used' }, memory.heapUsed);
      this.memoryUsage.set({ type: 'heap_rss' }, memory.rss);
      this.memoryUsage.set({ type: 'external' }, memory.external);

      // Можно добавить метрики подключений к БД
      // this.activeConnections.set({ type: 'database' }, db.getActiveConnections());
    }, 15000); // Каждые 15 секунд
  }

  /**
   * Регистрация бизнес-операции
   */
  recordCategoryOperation(
    operation: string,
    status: 'success' | 'error',
    userRole?: string,
  ) {
    this.categoryOperations.inc({
      operation,
      status,
      user_role: userRole || 'unknown',
    });

    // Также записываем как активность пользователя
    if (userRole) {
      this.userActivities.inc({
        action: operation,
        resource: 'category',
        user_role: userRole,
      });
    }
  }

  /**
   * Регистрация HTTP запроса
   */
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
      duration / 1000, // Конвертируем в секунды
    );
  }

  /**
   * Регистрация ошибки
   */
  recordError(
    errorType: string,
    service: string,
    method?: string,
    userRole?: string,
  ) {
    this.errorsTotal.inc({
      type: errorType,
      service,
      method: method || 'unknown',
      user_role: userRole || 'anonymous',
    });
  }

  /**
   * Регистрация запроса к базе данных
   */
  recordDatabaseQuery(
    operation: string,
    table: string,
    duration: number,
    success: boolean,
  ) {
    this.databaseQueryDuration.observe(
      {
        operation,
        table,
        success: success.toString(),
      },
      duration / 1000,
    );
  }

  /**
   * Нормализация пути для метрик (чтобы избежать кардинальности)
   */
  private normalizeRoute(route: string): string {
    if (!route) return 'unknown';

    // Заменяем ID в пути на :id
    return route
      .replace(/\/\d+/g, '/:id')
      .replace(/\/[a-fA-F0-9-]{36}/g, '/:uuid') // UUID
      .replace(/\/[^/]+\/[^/]+\/[^/]+/g, '/:param/:param/:param')
      .replace(/\/[^/]+\/[^/]+/g, '/:param/:param')
      .replace(/\/[^/]+/g, '/:param');
  }

  /**
   * Получить все метрики в текстовом формате Prometheus
   */
  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  /**
   * Получить метрики в JSON формате
   */
  async getMetricsAsJson(): Promise<any> {
    return this.registry.getMetricsAsJSON();
  }
}
