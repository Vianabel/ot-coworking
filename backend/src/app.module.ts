import {Module, MiddlewareConsumer, NestModule, RequestMethod} from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { ClientsModule } from './clients/clients.module';
import {AuthMiddleware} from "./users/jwt-auth.middleware";
import { AdminModule } from './admin/admin.module';
import { CoworkingModule } from './coworking/coworking.module';
import { PictureModule } from './picture/picture.module';
import { CategoryModule } from './category/category.module';
import { FacilityTypeModule } from './facility-type/facility-type.module';
import { FacilityCategoryModule } from './facility_category/facility_category.module';
import { PropertyModule } from './property/property.module';
import { LocationModule } from './location/location.module';
import { PaymentsModule } from './payments/payments.module';
import { FeedbackModule } from './feedback/feedback.module';

@Module({
  imports: [UsersModule, ClientsModule, AdminModule, CoworkingModule, PictureModule, CategoryModule, FacilityTypeModule, FacilityCategoryModule, PropertyModule, LocationModule, PaymentsModule, FeedbackModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware)
        .exclude(
     { path: 'payments/webhook/receive', method: RequestMethod.POST },
            { path: 'payments/webhook/', method: RequestMethod.POST },
            { path: 'payments/webhook', method: RequestMethod.POST },
        )
        .forRoutes(
        { path: 'coworkings', method: RequestMethod.POST },
               { path: 'coworkings/:id', method: RequestMethod.PUT },
               { path: 'coworkings/:id', method: RequestMethod.DELETE },
               { path: 'pictures/', method: RequestMethod.POST },
               { path: 'pictures/:id', method: RequestMethod.PUT },
               { path: 'pictures/:id', method: RequestMethod.DELETE },
               { path: 'pricings/', method: RequestMethod.POST },
               { path: 'pricings/:id', method: RequestMethod.PUT },
               { path: 'pricings/:id', method: RequestMethod.DELETE },
               { path: 'categories/', method: RequestMethod.POST },
               { path: 'categories/:id', method: RequestMethod.PUT },
               { path: 'categories/:id', method: RequestMethod.DELETE },
               { path: 'facility-types/', method: RequestMethod.POST },
               { path: 'facility-types/:id', method: RequestMethod.PUT },
               { path: 'facility-types/:id', method: RequestMethod.DELETE },
               { path: 'facility-categories/', method: RequestMethod.POST },
               { path: 'facility-categories/:id', method: RequestMethod.PUT },
               { path: 'facility-categories/:id', method: RequestMethod.DELETE },
               { path: 'properties/', method: RequestMethod.POST },
               { path: 'properties/:id', method: RequestMethod.PUT },
               { path: 'properties/:id', method: RequestMethod.DELETE },
               { path: 'facility-types/coworking', method: RequestMethod.POST },
               { path: 'facility-types/coworking/quantity', method: RequestMethod.PUT },
               { path: 'facility-types/coworking/:coworkingId/:facilityTypeId', method: RequestMethod.DELETE },
               { path: 'locations/', method: RequestMethod.POST },
               { path: 'locations/:id', method: RequestMethod.PUT },
               { path: 'locations/:id', method: RequestMethod.DELETE },
               { path: 'admins/', method: RequestMethod.POST },
               { path: 'admins/:id', method: RequestMethod.DELETE },
               { path: 'users/logout', method: RequestMethod.POST },
               { path: 'users/refresh-token', method: RequestMethod.POST },
               { path: 'profiles/edit', method: RequestMethod.PATCH },
               { path: 'payments/', method: RequestMethod.GET },
               { path: 'payments/:id', method: RequestMethod.POST },
               { path: 'payments/:id/cancel', method: RequestMethod.PATCH },
               { path: 'feedback/:id', method: RequestMethod.POST },
               { path: 'feedback/:id', method: RequestMethod.PATCH },
               { path: 'feedback/:id', method: RequestMethod.DELETE },
               { path: 'feedback/coworking/:id', method: RequestMethod.GET }//TODO:этот здесь вероятно не надо,
    );//TODO:только нужные маршруты выставить
  }
}