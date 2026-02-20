import {
  Module,
  MiddlewareConsumer,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { ClientsModule } from './clients/clients.module';
import { CoworkingModule } from './coworkings/coworking.module';
import { PictureModule } from './pictures/picture.module';
import { CategoryModule } from './categories/category.module';
import { FacilityTypeModule } from './facility-type/facility-type.module';
import { FacilityCategoryModule } from './facility_category/facility_category.module';
import { PropertyModule } from './properties/property.module';
import { LocationModule } from './locations/location.module';
import { PaymentsModule } from './payments/payments.module';
import { FeedbackModule } from './feedbacks/feedback.module';
import { EmailModule } from './email/email.module';
import { TokenModule } from './auth/tokens/token.module';
import { AuthModule } from './auth/auth.module';
import { AuthController } from './auth/auth.controller';
import { GoogleStrategy } from './auth/google.strategy';
import { Role } from '@prisma/client';
import {
  authMiddleware,
  optionalAuthMiddleware,
} from './middlewares/jwt-auth.middleware';
import { FavoriteModule } from './favorite/favorite.module';
import { NotificationModule } from './notifications/notifications.module';
import { S3Service } from './pictures/s3.service';
import { QrCodeModule } from './qr-codes/qr-code.module';
import { StatisticsModule } from './statistics/statistics.module';
import { LoggerModule } from 'nestjs-pino';
import { pinoProductionConfig } from './config/pino-production.config';
import { HealthController } from './health/health.controller';
import { MetricsModule } from './metrics/metrics.module';
import { MetricsController } from './metrics/metrics.controller';
import { MetricsMiddleware } from './middlewares/metrics.middleware';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MetricsInterceptor } from './interceptors/metrics.interceptor';
import { GoogleCalendarModule } from './google-calendar/google-calendar.module';
import { PushModule } from './push/push.module';
import { Post } from '@nestjs/common';

@Module({
  imports: [
    LoggerModule.forRootAsync({
      useFactory: async () => {
        return process.env.NODE_ENV === 'production'
          ? pinoProductionConfig
          : {
              pinoHttp: {
                level: 'debug',
                transport: {
                  target: 'pino-pretty',
                  options: {
                    colorize: true,
                    translateTime: 'SYS:standard',
                    ignore: 'pid,hostname',
                  },
                },
              },
            };
      },
    }),
    MetricsModule,
    ClientsModule,
    TokenModule,
    PassportModule.register({ defaultStrategy: 'google' }),
    AuthModule,
    CoworkingModule,
    PictureModule,
    CategoryModule,
    FacilityTypeModule,
    FacilityCategoryModule,
    PropertyModule,
    LocationModule,
    PaymentsModule,
    QrCodeModule,
    FeedbackModule,
    EmailModule,
    FavoriteModule,
    NotificationModule,
    StatisticsModule,
    GoogleCalendarModule,
    PushModule,
  ],
  controllers: [AuthController, HealthController, MetricsController],
  providers: [
    GoogleStrategy,
    S3Service,
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    const adminOnly = [
      { path: 'coworkings', method: RequestMethod.POST },
      { path: 'coworkings/:id/copy', method: RequestMethod.POST },
      { path: 'coworkings/:id', method: RequestMethod.PUT },
      { path: 'coworkings/:id', method: RequestMethod.DELETE },

      { path: 'pictures', method: RequestMethod.POST },
      { path: 'pictures/bulk', method: RequestMethod.POST },
      { path: 'pictures/:id', method: RequestMethod.PUT },
      { path: 'pictures/:id', method: RequestMethod.DELETE },

      { path: 'pricings', method: RequestMethod.POST },
      { path: 'pricings/:id', method: RequestMethod.PUT },
      { path: 'pricings/:id', method: RequestMethod.DELETE },

      { path: 'categories', method: RequestMethod.POST },
      { path: 'categories/:id', method: RequestMethod.PUT },
      { path: 'categories/:id', method: RequestMethod.DELETE },

      { path: 'facility-types', method: RequestMethod.POST },
      { path: 'facility-types/:id', method: RequestMethod.PUT },
      { path: 'facility-types/:id', method: RequestMethod.DELETE },

      { path: 'facility-types/coworking', method: RequestMethod.POST },
      { path: 'facility-types/coworking/quantity', method: RequestMethod.PUT },
      {
        path: 'facility-types/coworking/:coworkingId/:facilityTypeId',
        method: RequestMethod.DELETE,
      },

      { path: 'facility-categories', method: RequestMethod.POST },
      { path: 'facility-categories/:id', method: RequestMethod.PUT },
      { path: 'facility-categories/:id', method: RequestMethod.DELETE },

      { path: 'properties', method: RequestMethod.POST },
      { path: 'properties/:id', method: RequestMethod.PUT },
      { path: 'properties/:id', method: RequestMethod.DELETE },

      { path: 'locations', method: RequestMethod.POST },
      { path: 'locations/:id', method: RequestMethod.PUT },
      { path: 'locations/:id', method: RequestMethod.DELETE },

      { path: 'statistics/*', method: RequestMethod.GET },
    ];

    const userOnly = [
      { path: 'profiles/me', method: RequestMethod.GET },
      { path: 'profiles/me', method: RequestMethod.PATCH },

      { path: 'feedback/coworking/:id', method: RequestMethod.POST },
      { path: 'feedback/coworking/:id/with-media', method: RequestMethod.POST },
      { path: 'feedback/:id/toggle-like', method: RequestMethod.POST },
      { path: 'feedback/:id/toggle-dislike', method: RequestMethod.POST },
      { path: 'feedback/:id', method: RequestMethod.PATCH },
      { path: 'feedback/:id/with-media', method: RequestMethod.PATCH },
      { path: 'feedback/:id', method: RequestMethod.DELETE },
      { path: 'feedback/canleave/:id', method: RequestMethod.GET },

      { path: 'payments', method: RequestMethod.GET },
      { path: 'payments/:id', method: RequestMethod.POST },
      { path: 'payments/:id/extend', method: RequestMethod.POST },
      { path: 'payments/:id/extend-day', method: RequestMethod.POST },
      { path: 'payments/:id/expand-backward', method: RequestMethod.POST },
      { path: 'payments/:id/expand-backward-day', method: RequestMethod.POST },
      { path: 'payments/:id/cancel', method: RequestMethod.PATCH },
      { path: 'payments/availability/:id', method: RequestMethod.GET },
      { path: 'payments/:id/receipt', method: RequestMethod.GET },
      { path: 'qr-code/:id', method: RequestMethod.GET },
      { path: 'payments/:id/coworking', method: RequestMethod.GET },

      { path: 'payments/multi-day/:id', method: RequestMethod.POST },
      { path: 'payments/availability-range/:id', method: RequestMethod.POST },
      { path: 'payments/:id/partial-refund', method: RequestMethod.POST },

      { path: 'favorites', method: RequestMethod.GET },
      { path: 'favorites/check/:coworkingId', method: RequestMethod.GET },
      { path: 'favorites', method: RequestMethod.POST },
      { path: 'favorites/:coworkingId', method: RequestMethod.DELETE },

      { path: 'auth/logout', method: RequestMethod.POST },
      { path: 'auth/submit-password', method: RequestMethod.POST },
      { path: 'auth/forgot-password', method: RequestMethod.POST },
      { path: 'auth/reset-password', method: RequestMethod.POST },

      { path: 'google-calendar/auth', method: RequestMethod.GET },
      { path: 'google-calendar/status', method: RequestMethod.GET },
      { path: 'google-calendar/auto-add', method: RequestMethod.POST },
      { path: 'google-calendar/disconnect', method: RequestMethod.DELETE },

      { path: 'push/subscribe', method: RequestMethod.POST },
      { path: 'push/unsubscribe', method: RequestMethod.DELETE },
    ];

    consumer.apply(MetricsMiddleware).forRoutes('*');

    consumer
      .apply(optionalAuthMiddleware())
      .forRoutes({ path: 'feedback/coworking/:id', method: RequestMethod.GET });

    consumer
      .apply(authMiddleware([Role.administrator]))
      .forRoutes(...adminOnly);

    consumer
      .apply(authMiddleware([Role.user, Role.administrator, Role.support]))
      .forRoutes(...userOnly);
  }
}
