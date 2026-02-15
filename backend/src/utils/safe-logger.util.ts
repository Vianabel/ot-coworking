import { PinoLogger } from 'nestjs-pino';
import { sanitizeObject } from './sanitize.util';

export class SafeLogger {
  constructor(
    private readonly logger: PinoLogger,
    private readonly context: string,
  ) {
    logger.setContext(context);
  }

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

  child(childContext: string): SafeLogger {
    return new SafeLogger(this.logger, `${this.context}.${childContext}`);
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
