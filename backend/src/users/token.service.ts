import { Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class TokenService {
    decodeToken(token: string): any {
        try {
            return jwt.verify(token, process.env.JWT_SECRET);
        } catch (error) {
            return jwt.decode(token);
        }
    }
}