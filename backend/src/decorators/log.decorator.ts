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

    descriptor.value = async function (...args: any[]) {
      // Получаем логгер из текущего контекста
      const logger: Logger = this.logger;

      if (!logger) {
        return originalMethod.apply(this, args);
      }

      const start = Date.now();
      const logContext = `${className}.${propertyKey}`;

      // Безопасно логируем аргументы, исключая Request и Response объекты
      const safeArgs = args.map((arg) => {
        // Пропускаем объекты Request и Response
        if (
          arg &&
          typeof arg === 'object' &&
          ('headers' in arg || 'method' in arg || 'url' in arg)
        ) {
          // Для Request объектов логируем только безопасные поля
          if ('user' in arg) {
            return {
              type: 'Request',
              user: arg.user,
              method: arg.method,
              url: arg.url,
              // Другие безопасные поля
            };
          }
          return { type: 'Request/Response', method: arg.method, url: arg.url };
        }
        return sanitizeObject(arg);
      });

      logger.debug(
        {
          context: logContext,
          method: propertyKey,
          args: safeArgs,
          event: 'method_started',
        },
        `Starting ${propertyKey}`,
      );

      try {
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

// Альтернативный вариант - добавить отдельную функцию для обработки Request объектов
export function sanitizeArgs(args: any[]): any[] {
  return args.map((arg) => {
    // Если это объект запроса Express
    if (arg && typeof arg === 'object' && 'headers' in arg) {
      const sanitizedReq = {
        method: arg.method,
        url: arg.url,
        params: arg.params,
        query: arg.query,
        ip: arg.ip,
        userAgent: arg.headers['user-agent'],
        user: arg.user ? { id: arg.user.id } : undefined,
      };
      return sanitizeObject(sanitizedReq);
    }
    return sanitizeObject(arg);
  });
}
