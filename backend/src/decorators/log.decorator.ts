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

    const metadataKeys = Reflect.getOwnMetadataKeys(originalMethod);
    const metadata = metadataKeys.reduce((acc, key) => {
      acc[key] = Reflect.getOwnMetadata(key, originalMethod);
      return acc;
    }, {});

    descriptor.value = async function (...args: any[]) {
      let logger: Logger;

      try {
        if (this && this.logger) {
          logger = this.logger;
        } else if (
          this &&
          this.constructor &&
          this.constructor.prototype.logger
        ) {
          logger = this.constructor.prototype.logger;
        } else {
          console.warn(
            `[LogExecution] No logger found in ${className}.${propertyKey}`,
          );
          return await originalMethod.apply(this, args);
        }
      } catch (error) {
        console.warn(`[LogExecution] Error getting logger: ${error.message}`);
        return await originalMethod.apply(this, args);
      }

      const start = Date.now();
      const logContext = `${className}.${propertyKey}`;

      const safeArgs = args.map((arg) => {
        if (arg && typeof arg === 'object') {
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

    Object.keys(metadata).forEach((key) => {
      Reflect.defineMetadata(key, metadata[key], descriptor.value);
    });

    Object.defineProperty(descriptor.value, 'name', {
      value: propertyKey,
      writable: false,
    });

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

    const metadataKeys = Reflect.getOwnMetadataKeys(originalMethod);
    const metadata = metadataKeys.reduce((acc, key) => {
      acc[key] = Reflect.getOwnMetadata(key, originalMethod);
      return acc;
    }, {});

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

    Object.keys(metadata).forEach((key) => {
      Reflect.defineMetadata(key, metadata[key], descriptor.value);
    });

    Object.defineProperty(descriptor.value, 'name', {
      value: propertyKey,
      writable: false,
    });

    return descriptor;
  };
}
