import {Module, MiddlewareConsumer, NestModule} from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { ClientsModule } from './clients/clients.module';
import {AuthMiddleware} from "./users/jwt-auth.middleware";
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [UsersModule, ClientsModule, AdminModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware).forRoutes('profile');
  }
}