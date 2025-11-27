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
import { authMiddleware } from './middlewares/jwt-auth.middleware';
import { FavoriteModule } from './favorite/favorite.module';
import { NotificationModule } from './payments/notifications/notifications.module';
import { S3Service } from './pictures/s3.service';
import { QrCodeModule } from './qr-codes/qr-code.module';
import { StatisticsModule } from './statistics/statistics.module';

@Module({
  imports: [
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
  ],
  controllers: [AuthController],
  providers: [GoogleStrategy, S3Service],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    const publicPaths = [
      { path: 'payments/webhook/receive', method: RequestMethod.POST },

      { path: 'auth/registration', method: RequestMethod.POST },
      { path: 'auth/login', method: RequestMethod.POST },
      { path: 'auth/refresh', method: RequestMethod.GET },
      { path: 'auth/activate/:link', method: RequestMethod.GET },

      { path: 'coworkings', method: RequestMethod.GET },
      { path: 'coworkings/:id', method: RequestMethod.GET },

      { path: 'categories', method: RequestMethod.GET },
      { path: 'categories/:id', method: RequestMethod.GET },

      { path: 'facility-types', method: RequestMethod.GET },
      { path: 'facility-types/:id', method: RequestMethod.GET },
      { path: 'facility-types/coworking/:id', method: RequestMethod.GET },
      { path: 'facility-categories', method: RequestMethod.GET },
      { path: 'facility-categories/:id', method: RequestMethod.GET },

      { path: 'feedback/coworking/:id', method: RequestMethod.GET },

      { path: 'locations', method: RequestMethod.GET },
      { path: 'locations/free/:coworkingId', method: RequestMethod.GET },
      { path: 'locations/free-new', method: RequestMethod.GET },
      { path: 'locations/:id', method: RequestMethod.GET },

      { path: 'pictures/:id', method: RequestMethod.GET },
      { path: 'properties/:id', method: RequestMethod.GET },
      { path: 'properties/item/:id', method: RequestMethod.GET },

      { path: 'favorites/count/:coworkingId', method: RequestMethod.GET },
    ];

    const adminOnly = [
      { path: 'coworkings', method: RequestMethod.POST },
      { path: 'coworkings/:id/copy', method: RequestMethod.POST },
      { path: 'coworkings/:id', method: RequestMethod.PUT },
      { path: 'coworkings/:id', method: RequestMethod.DELETE },

      { path: 'pictures', method: RequestMethod.POST },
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

      // { path: 'feedback/:id', method: RequestMethod.PATCH },
      // { path: 'feedback/:id', method: RequestMethod.DELETE },
    ];

    const userOnly = [
      { path: 'profiles/me', method: RequestMethod.GET },
      { path: 'profiles/me', method: RequestMethod.PATCH },

      { path: 'feedback/coworking/:id', method: RequestMethod.POST },
      { path: 'feedback/:id', method: RequestMethod.PATCH },
      { path: 'feedback/:id', method: RequestMethod.DELETE },

      { path: 'payments', method: RequestMethod.GET },
      { path: 'payments/:id', method: RequestMethod.POST },
      { path: 'payments/:id/cancel', method: RequestMethod.PATCH },
      { path: 'payments/availability/:id', method: RequestMethod.GET },
      { path: 'payments/:id/receipt', method: RequestMethod.GET },
      { path: 'qr-code/:id', method: RequestMethod.GET },
      { path: 'payments/:id/coworking', method: RequestMethod.GET },

      { path: 'favorites', method: RequestMethod.GET },
      { path: 'favorites/check/:coworkingId', method: RequestMethod.GET },
      { path: 'favorites', method: RequestMethod.POST },
      { path: 'favorites/:coworkingId', method: RequestMethod.DELETE },

      { path: 'auth/logout', method: RequestMethod.POST },
      { path: 'auth/submit-password', method: RequestMethod.POST },
    ];

    consumer
      .apply(authMiddleware([Role.administrator]))
      .forRoutes(...adminOnly);

    consumer
      .apply(authMiddleware([Role.user, Role.administrator, Role.support]))
      .forRoutes(...userOnly);
  }
}
