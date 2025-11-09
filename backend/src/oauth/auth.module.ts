import {Module} from '@nestjs/common';
import {PassportModule} from '@nestjs/passport';
import {AuthController} from './auth.controller';
import {GoogleStrategy} from './google.strategy';
import {UsersModule} from '../users/users.module';
import {TokenModule} from '../token/token.module';

@Module({
    imports: [
        PassportModule.register({defaultStrategy: 'google'}),
        UsersModule,
        TokenModule,
    ],
    controllers: [AuthController],
    providers: [
        GoogleStrategy,
    ],
})
export class AuthModule {
}
