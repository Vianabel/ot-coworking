import { Logger } from 'nestjs-pino';
import { sanitizeObject } from '../utils/sanitize.util';

export function LogExecution() {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;
    const className = target.constructor.name;

    // ВАЖНО: Сохраняем оригинальный метод как стрелочную функцию
    descriptor.value = async function (...args: any[]) {
      // ВАЖНО: Получаем логгер корректно
      let logger: Logger;

      try {
        // Пытаемся получить логгер разными способами
        if (this && this.logger) {
          logger = this.logger;
        } else if (
          this &&
          this.constructor &&
          this.constructor.prototype.logger
        ) {
          logger = this.constructor.prototype.logger;
        } else {
          // Если логгер не найден, всё равно выполняем метод
          console.warn(
            `[LogExecution] No logger found in ${className}.${propertyKey}`,
          );
          return await originalMethod.apply(this, args);
        }
      } catch (error) {
        // Если ошибка при получении логгера, всё равно выполняем метод
        console.warn(`[LogExecution] Error getting logger: ${error.message}`);
        return await originalMethod.apply(this, args);
      }

      const start = Date.now();
      const logContext = `${className}.${propertyKey}`;

      // Безопасно логируем аргументы
      const safeArgs = args.map((arg) => {
        if (arg && typeof arg === 'object') {
          // Пропускаем сложные объекты
          if (arg instanceof Date) return arg;
          if (Array.isArray(arg)) return `[Array(${arg.length})]`;
          if (arg.constructor && arg.constructor.name) {
            return `[${arg.constructor.name}]`;
          }
        }
        return sanitizeObject(arg);
      });

      try {
        logger.debug(
          {
            context: logContext,
            method: propertyKey,
            args: safeArgs,
            event: 'method_started',
          },
          `Starting ${propertyKey}`,
        );

        // ВАЖНО: Выполняем оригинальный метод с правильным контекстом
        const result = await originalMethod.apply(this, args);
        const duration = Date.now() - start;

        logger.debug(
          {
            context: logContext,
            method: propertyKey,
            duration,
            event: 'method_completed',
          },
          `Completed ${propertyKey} in ${duration}ms`,
        );

        return result;
      } catch (error) {
        const duration = Date.now() - start;

        logger.error(
          {
            context: logContext,
            method: propertyKey,
            duration,
            error: error.message,
            stack: error.stack,
            event: 'method_failed',
          },
          `Failed ${propertyKey} after ${duration}ms`,
        );

        throw error;
      }
    };

    return descriptor;
  };
}

export function SimpleLog() {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const logger = this.logger;
      const start = Date.now();

      if (logger) {
        logger.debug(`${target.constructor.name}.${propertyKey} started`);
      }

      try {
        const result = await originalMethod.apply(this, args);

        if (logger) {
          const duration = Date.now() - start;
          logger.debug(
            `${target.constructor.name}.${propertyKey} completed in ${duration}ms`,
          );
        }

        return result;
      } catch (error) {
        if (logger) {
          const duration = Date.now() - start;
          logger.error(
            `${target.constructor.name}.${propertyKey} failed after ${duration}ms: ${error.message}`,
          );
        }
        throw error;
      }
    };

    return descriptor;
  };
}
