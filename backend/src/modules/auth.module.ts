import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from '../controllers/auth.controller';
import { GoogleStrategy } from '../oauth/google.strategy';
import { TokenModule } from './token.module';
import { PrismaService } from '../prisma.service';
import { EmailModule } from './email.module';
import { UserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'google' }),
    TokenModule,
    EmailModule,
  ],
  controllers: [AuthController],
  providers: [GoogleStrategy, UserRepository, PrismaService, AuthService],
  exports: [AuthService],
})
export class AuthModule {}
