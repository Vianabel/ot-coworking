import { PinoLogger } from 'nestjs-pino';
import { sanitizeObject } from './sanitize.util';

export class SafeLogger {
  constructor(
    private readonly logger: PinoLogger,
    private readonly context: string,
  ) {
    logger.setContext(context);
  }

  /**
   * Логирование начала метода
   */
  start(method: string, args?: any) {
    this.logger.debug(
      {
        method,
        args: this.sanitizeArgs(args),
        event: 'method_started',
        context: `${this.context}.${method}`,
      },
      `Starting ${method}`,
    );
  }

  /**
   * Логирование успешного завершения метода
   */
  success(method: string, result?: any, startTime?: number) {
    const duration = startTime ? Date.now() - startTime : 0;
    this.logger.debug(
      {
        method,
        duration,
        result: this.sanitizeResult(result),
        event: 'method_completed',
        context: `${this.context}.${method}`,
      },
      `Completed ${method} in ${duration}ms`,
    );
  }

  /**
   * Логирование ошибки метода
   */
  error(method: string, error: Error, startTime?: number) {
    const duration = startTime ? Date.now() - startTime : 0;
    this.logger.error(
      {
        method,
        duration,
        error: error.message,
        stack: error.stack,
        event: 'method_failed',
        context: `${this.context}.${method}`,
      },
      `Failed ${method} after ${duration}ms`,
    );
  }

  /**
   * Логирование информации
   */
  info(message: string, data?: any) {
    this.logger.info(
      {
        message,
        data: this.sanitizeData(data),
        context: this.context,
      },
      message,
    );
  }

  /**
   * Логирование предупреждения
   */
  warn(message: string, data?: any) {
    this.logger.warn(
      {
        message,
        data: this.sanitizeData(data),
        context: this.context,
      },
      message,
    );
  }

  /**
   * Логирование отладки
   */
  debug(message: string, data?: any) {
    this.logger.debug(
      {
        message,
        data: this.sanitizeData(data),
        context: this.context,
      },
      message,
    );
  }

  /**
   * Создание дочернего логгера с новым контекстом
   */
  child(childContext: string): SafeLogger {
    return new SafeLogger(this.logger, `${this.context}.${childContext}`);
  }

  /**
   * Хелпер для безопасного логирования метода
   */
  async wrapMethod<T>(
    methodName: string,
    method: () => Promise<T>,
    args?: any,
  ): Promise<T> {
    const startTime = Date.now();

    try {
      this.start(methodName, args);
      const result = await method();
      this.success(methodName, result, startTime);
      return result;
    } catch (error) {
      this.error(methodName, error as Error, startTime);
      throw error;
    }
  }

  /**
   * Хелпер для безопасного логирования метода без возврата значения
   */
  async wrapVoidMethod(
    methodName: string,
    method: () => Promise<void>,
    args?: any,
  ): Promise<void> {
    const startTime = Date.now();

    try {
      this.start(methodName, args);
      await method();
      this.success(methodName, undefined, startTime);
    } catch (error) {
      this.error(methodName, error as Error, startTime);
      throw error;
    }
  }

  private sanitizeArgs(args: any): any {
    if (args === undefined || args === null) return args;

    if (Array.isArray(args)) {
      return args.map((arg) => this.sanitizeData(arg));
    }

    return this.sanitizeData(args);
  }

  private sanitizeResult(result: any): any {
    if (result === undefined || result === null) return result;

    // Не логируем большие объекты
    if (typeof result === 'object') {
      if (Buffer.isBuffer(result)) return '[Buffer]';
      if (result.constructor?.name === 'Stream') return '[Stream]';
      if (Object.keys(result).length > 10) {
        return '[Large Object]';
      }
    }

    return this.sanitizeData(result);
  }

  private sanitizeData(data: any): any {
    try {
      return sanitizeObject(data);
    } catch (error) {
      return '[Error sanitizing data]';
    }
  }
}

// Фабрика для создания логгеров
export function createSafeLogger(
  logger: PinoLogger,
  context: string,
): SafeLogger {
  return new SafeLogger(logger, context);
}
