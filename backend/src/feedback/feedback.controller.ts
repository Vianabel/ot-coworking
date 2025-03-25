import { Body, Controller, Get, Param, Patch, Post, UseGuards, Req } from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import {IsClientGuard} from "../clients/is-client.guard";
import {FeedbackDto} from "./feedback.dto";

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('/coworking/:id')
  async getFeedbacksByCoworking(@Param('id') coworkingId: number) {
    return this.feedbackService.getFeedbacksByCoworking(coworkingId);
  }

  @Post('/')
  @UseGuards(IsClientGuard)
  async createFeedback(@Body() dto: FeedbackDto, @Req() req: any) {
    const roleId = req.user;
    return this.feedbackService.createFeedback(roleId, dto);
  }

  @Patch('/:id')
  @UseGuards(IsClientGuard)
  async updateFeedback(@Param('id') id: number, @Body() dto: FeedbackDto, @Req() req: any) {
    const roleId = req.user;
    return this.feedbackService.updateFeedback(id, roleId, dto);
  }

}
