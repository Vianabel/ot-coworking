import { Controller, Post, Delete, Body, Req } from '@nestjs/common';
import { PushService } from './push.service';

@Controller('push')
export class PushController {
  constructor(private pushService: PushService) {}

  @Post('subscribe')
  async subscribe(@Body() subscription: any, @Req() req: any) {
    const userId: string = req.user.id;
    const userAgent = req.headers['user-agent'];
    await this.pushService.saveSubscription(userId, subscription, userAgent);
    return { success: true };
  }

  @Delete('unsubscribe')
  async unsubscribe(@Body('endpoint') endpoint: string) {
    await this.pushService.removeSubscription(endpoint);
    return { success: true };
  }
}
