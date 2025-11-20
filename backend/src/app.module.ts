import {
  Module,
  MiddlewareConsumer,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { UsersModule } from './modules/users.module';
import { PassportModule } from '@nestjs/passport';
import { ClientsModule } from './modules/clients.module';
import { CoworkingModule } from './modules/coworking.module';
import { PictureModule } from './modules/picture.module';
import { CategoryModule } from './modules/category.module';
import { FacilityTypeModule } from './modules/facility-type.module';
import { FacilityCategoryModule } from './modules/facility_category.module';
import { PropertyModule } from './modules/property.module';
import { LocationModule } from './modules/location.module';
import { PaymentsModule } from './modules/payments.module';
import { FeedbackModule } from './modules/feedback.module';
import { EmailModule } from './modules/email.module';
import { TokenModule } from './modules/token.module';
import { AuthModule } from './modules/auth.module';
import { AuthController } from './controllers/auth.controller';
import { GoogleStrategy } from './oauth/google.strategy';
import { Role } from '@prisma/client';
import { authMiddleware } from './middlewares/jwt-auth.middleware';
import { FavoriteModule } from './modules/favorite.module';
import { NotificationModule } from './modules/notifications.module';
import { S3Service } from './services/s3.service';

@Module({
  imports: [
    UsersModule,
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
    FeedbackModule,
    EmailModule,
    FavoriteModule,
    NotificationModule,
  ],
  controllers: [AuthController],
  providers: [GoogleStrategy, S3Service],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Публичные пути (точно такие, какие приходят в запросе)
    const publicPaths = [
      { path: 'payments/webhook/receive', method: RequestMethod.POST },

      // users
      { path: 'users/registration', method: RequestMethod.POST },
      { path: 'users/login', method: RequestMethod.POST },
      { path: 'users/refresh', method: RequestMethod.GET },
      { path: 'users/activate/:link', method: RequestMethod.GET },

      // coworkings
      { path: 'coworkings', method: RequestMethod.GET },
      { path: 'coworkings/all', method: RequestMethod.GET },
      { path: 'coworkings/filter', method: RequestMethod.GET },
      { path: 'coworkings/:id', method: RequestMethod.GET },

      // categories
      { path: 'categories', method: RequestMethod.GET },
      { path: 'categories/:id', method: RequestMethod.GET },

      // facility types / categories
      { path: 'facility-types', method: RequestMethod.GET },
      { path: 'facility-types/:id', method: RequestMethod.GET },
      { path: 'facility-types/coworking/:id', method: RequestMethod.GET },
      { path: 'facility-categories', method: RequestMethod.GET },
      { path: 'facility-categories/:id', method: RequestMethod.GET },

      // feedback public list
      { path: 'feedback/coworking/:id', method: RequestMethod.GET },

      // locations
      { path: 'locations', method: RequestMethod.GET },
      { path: 'locations/all', method: RequestMethod.GET },
      { path: 'locations/free/:coworkingId', method: RequestMethod.GET },
      { path: 'locations/free-new', method: RequestMethod.GET },
      { path: 'locations/:id', method: RequestMethod.GET },

      // pictures / properties read
      { path: 'pictures/:id', method: RequestMethod.GET },
      { path: 'pictures/by-id/:id', method: RequestMethod.GET },
      { path: 'properties/:id', method: RequestMethod.GET },
      { path: 'properties/item/:id', method: RequestMethod.GET },

      { path: 'favorites/count/:coworkingId', method: RequestMethod.GET },
    ];

    // Админские защищённые маршруты (явно)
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

      // feedback moderation
      { path: 'feedback/:id', method: RequestMethod.PATCH },
      { path: 'feedback/:id', method: RequestMethod.DELETE },
      // другие админские эндпоинты...
    ];

    // Пользовательские защищённые маршруты (user)
    const userOnly = [
      { path: 'profiles/me', method: RequestMethod.GET },
      { path: 'profiles/me', method: RequestMethod.PATCH },

      { path: 'feedback/:id', method: RequestMethod.POST }, // создание отзывов для аутентифицированных пользователей

      // user payments / receipts
      { path: 'payments', method: RequestMethod.GET },
      { path: 'payments/:id', method: RequestMethod.POST },
      { path: 'payments/:id/cancel', method: RequestMethod.PATCH },
      { path: 'payments/availability/:id', method: RequestMethod.GET },
      { path: 'payments/:id/receipt', method: RequestMethod.GET },
      { path: 'payments/:id/qr-code', method: RequestMethod.GET },
      { path: 'payments/:id/coworking', method: RequestMethod.GET },

      { path: 'favorites', method: RequestMethod.GET },
      { path: 'favorites/ids', method: RequestMethod.GET },
      { path: 'favorites/check/:coworkingId', method: RequestMethod.GET },
      { path: 'favorites', method: RequestMethod.POST },
      { path: 'favorites', method: RequestMethod.DELETE },
      { path: 'favorites/:coworkingId', method: RequestMethod.DELETE },

      { path: 'users/logout', method: RequestMethod.POST },
      { path: 'users/submit-password', method: RequestMethod.POST },
    ];

    consumer
      .apply(authMiddleware([Role.administrator]))
      .forRoutes(...adminOnly);

    consumer
      .apply(authMiddleware([Role.user, Role.administrator, Role.support]))
      .forRoutes(...userOnly);
  }
}
