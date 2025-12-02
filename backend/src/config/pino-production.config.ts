import { Params } from 'nestjs-pino';
import * as pino from 'pino';
import { join } from 'path';
import { Request, Response } from 'express';

export const pinoProductionConfig: Params = {
  pinoHttp: {
    level: process.env.LOG_LEVEL || 'info',

    // Форматирование для структурированных логов (JSON)
    formatters: {
      level: (label) => ({ level: label.toUpperCase() }),
    },

    // Таймстамп в ISO формате для Loki
    timestamp: pino.stdTimeFunctions.isoTime,

    // Ключи для лучшей структуризации
    messageKey: 'message',
    errorKey: 'error',

    // Используем стандартные сериализаторы pino для Express
    serializers: {
      req: pino.stdSerializers.req,
      res: pino.stdSerializers.res,
      err: pino.stdSerializers.err,
    },

    // Кастомные поля для всех логов
    mixin: () => ({
      service: 'coworking-api',
      environment: process.env.NODE_ENV || 'production',
      version: process.env.APP_VERSION || '1.0.0',
      node_version: process.version,
      hostname: process.env.HOSTNAME || require('os').hostname(),
    }),

    // Конфигурация для автоматического логирования HTTP запросов
    autoLogging: {
      ignore: (req: Request) => {
        // Игнорируем health check запросы
        const url = req.url || '';
        return (
          url === '/health' ||
          url.includes('/metrics') ||
          url === '/favicon.ico' ||
          url.includes('/api/docs')
        );
      },
    },

    // Настраиваем транспорт в зависимости от переменной окружения
    transport: (() => {
      if (process.env.LOG_TO_FILE === 'true') {
        // Писать в файл (для Promtail)
        return {
          targets: [
            {
              target: 'pino/file',
              options: {
                destination: join(process.cwd(), 'logs', 'app.log'),
                mkdir: true,
              },
              level: process.env.LOG_LEVEL || 'info',
            },
          ],
        };
      } else {
        // Писать только в stdout (стандартный вывод Docker)
        return {
          target: 'pino/file',
          options: { destination: 1 }, // 1 = stdout
        };
      }
    })(),

    // Маскирование чувствительных данных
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

    // Дополнительные настройки - расширяем стандартные свойства
    customProps: (req: Request, res: Response) => {
      // Добавляем информацию о пользователе из вашего middleware
      const customProps: any = {
        context: 'HTTP',
        timestamp: new Date().toISOString(),
      };

      // Добавляем информацию о пользователе, если есть
      if (req.user) {
        customProps.userId = (req.user as any).id;
        customProps.userRole = (req.user as any).role;
      }

      return customProps;
    },

    // Опции для производительности
    base: undefined,
  },
};
