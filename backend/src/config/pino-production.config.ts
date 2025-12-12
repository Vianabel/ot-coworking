import { Params } from 'nestjs-pino';
import * as pino from 'pino';
import { join } from 'path';
import { Request, Response } from 'express';

export const pinoProductionConfig: Params = {
  pinoHttp: {
    level: process.env.LOG_LEVEL || 'info',

    formatters: {
      level: (label) => ({ level: label.toUpperCase() }),
    },

    timestamp: pino.stdTimeFunctions.isoTime,

    messageKey: 'message',
    errorKey: 'error',

    serializers: {
      req: pino.stdSerializers.req,
      res: pino.stdSerializers.res,
      err: pino.stdSerializers.err,
    },

    mixin: () => ({
      service: 'coworking-api',
      environment: process.env.NODE_ENV || 'production',
      version: process.env.APP_VERSION || '1.0.0',
      node_version: process.version,
      hostname: process.env.HOSTNAME || require('os').hostname(),
    }),

    autoLogging: {
      ignore: (req: Request) => {
        const url = req.url || '';
        return (
          url === '/health' ||
          url.includes('/metrics') ||
          url === '/favicon.ico' ||
          url.includes('/api/docs')
        );
      },
    },

    transport:
      process.env.LOG_TO_FILE === 'true'
        ? {
            target: 'pino/file',
            options: {
              destination: join(process.cwd(), 'logs', 'app.log'),
              mkdir: true,
            },
          }
        : {
            target: 'pino-pretty',
            options: {
              colorize: false,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            },
          },

    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.body.password',
        'req.body.token',
        'req.body.refreshToken',
        'req.body.email',
      ],
      censor: '***REDACTED***',
    },

    customProps: (req: Request, res: Response) => {
      const customProps: any = {
        context: 'HTTP',
        timestamp: new Date().toISOString(),
      };

      if (req.user) {
        customProps.userId = (req.user as any).id;
        customProps.userRole = (req.user as any).role;
      }

      return customProps;
    },

    base: undefined,
  },
};
