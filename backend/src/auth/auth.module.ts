import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { GoogleStrategy } from './google.strategy';
import { TokenModule } from './tokens/token.module';
import { PrismaService } from '../prisma.service';
import { EmailModule } from '../email/email.module';
import { UserRepository } from '../repositories/user.repository';
import { AuthService } from './auth.service';
import { MetricsModule } from '../metrics/metrics.module';
import { PasswordResetTokenRepository } from './password-reset-token.repository';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'google' }),
    TokenModule,
    EmailModule,
    MetricsModule,
  ],
  controllers: [AuthController],
  providers: [
    GoogleStrategy,
    UserRepository,
    PrismaService,
    AuthService,
    PasswordResetTokenRepository,
  ],
  exports: [AuthService],
})
export class AuthModule {}
