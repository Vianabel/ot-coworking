import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from '../controllers/auth.controller';
import { GoogleStrategy } from '../oauth/google.strategy';
import { UsersModule } from './users.module';
import { TokenModule } from './token.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'google' }),
    UsersModule,
    TokenModule,
  ],
  controllers: [AuthController],
  providers: [GoogleStrategy],
})
export class AuthModule {}
