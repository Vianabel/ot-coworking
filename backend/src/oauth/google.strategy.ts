import * as dotenv from "dotenv";
dotenv.config();
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, StrategyOptions } from "passport-google-oauth20";
import { Injectable } from "@nestjs/common";
import * as process from "node:process";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
  constructor() {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      callbackURL: process.env.GOOGLE_CALLBACK_URL as string,
      scope: ["email", "profile"],
      passReqToCallback: false,
    } as StrategyOptions);
  }

  async validate(accessToken: string, refreshToken: string, profile: any) {
    const { name, emails, photos, id } = profile;
    return {
      googleId: id,
      email: emails[0].value,
      firstName: name.givenName,
      lastName: name.familyName,
      picture: photos[0].value,
      accessToken,
    };
  }
}
