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

@Module({
  imports: [UsersModule, ClientsModule, AdminModule, CoworkingModule, PictureModule, CategoryModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware).forRoutes(
        { path: 'coworking/add', method: RequestMethod.POST },
               { path: 'coworking/edit/:id', method: RequestMethod.PUT },
               { path: 'coworking/delete/:id', method: RequestMethod.DELETE },
               { path: 'picture/add', method: RequestMethod.POST },
               { path: 'picture/edit', method: RequestMethod.PUT },
               { path: 'picture/delete', method: RequestMethod.DELETE }
    );//TODO:только нужные маршруты выставить
  }
}