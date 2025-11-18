import {
  Module,
  MiddlewareConsumer,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { UsersModule } from './users/users.module';
import { PassportModule } from '@nestjs/passport';
import { ClientsModule } from './clients/clients.module';
import { CoworkingModule } from './coworking/coworking.module';
import { PictureModule } from './picture/picture.module';
import { CategoryModule } from './category/category.module';
import { FacilityTypeModule } from './facility-type/facility-type.module';
import { FacilityCategoryModule } from './facility_category/facility_category.module';
import { PropertyModule } from './property/property.module';
import { LocationModule } from './location/location.module';
import { PaymentsModule } from './payments/payments.module';
import { FeedbackModule } from './feedback/feedback.module';
import { EmailModule } from './email/email.module';
import { TokenModule } from './token/token.module';
import { AuthModule } from './oauth/auth.module';
import { AuthController } from './oauth/auth.controller';
import { GoogleStrategy } from './oauth/google.strategy';
import { Role } from '@prisma/client';
import { authMiddleware } from './middlewares/jwt-auth.middleware';
import { FavoriteModule } from './favorite/favorite.module';
import { NotificationModule } from './notifications/notifications.module';
import { S3Service } from './s3/s3.service';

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
      { path: 'payments/:id', method: RequestMethod.POST },
      { path: 'payments/:id/cancel', method: RequestMethod.PATCH },
      { path: 'payments/availability/:id', method: RequestMethod.GET },
      { path: 'payments/:id/receipt', method: RequestMethod.GET },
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

    // 1) Повесим глобальное middleware для всех маршрутов, но исключим публичные пути
    consumer
      .apply(authMiddleware([Role.user, Role.administrator, Role.support]))
      .exclude(...publicPaths)
      .forRoutes({ path: '*', method: RequestMethod.ALL });

    // 2) Повесим админское требование только для adminOnly маршрутов
    consumer
      .apply(authMiddleware([Role.administrator]))
      .forRoutes(...adminOnly);

    // 3) Повесим user требование только для userOnly маршрутов
    consumer
      .apply(authMiddleware([Role.user, Role.administrator, Role.support]))
      .forRoutes(...userOnly);
  }
}
