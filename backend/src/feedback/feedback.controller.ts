import {Body, Controller, Get, Param, Patch, Post, UseGuards, Req, ValidationPipe, UsePipes} from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import {IsClientGuard} from "../clients/is-client.guard";
import {FeedbackDto} from "./feedback.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('/coworking/:id')
  @ApiOperation({summary:"Get feedbacks by coworking"})
  async getFeedbacksByCoworking(@Param('id') coworkingId: number) {
    return this.feedbackService.getFeedbacksByCoworking(coworkingId);
  }

  @Post('/:id')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Add feedback to coworking by id"})
  async createFeedback(@Body() dto: FeedbackDto, @Req() req: any, @Param('id') coworkingId: number) {
    const roleId = req.user;
    return this.feedbackService.createFeedback(roleId, dto, coworkingId);
  }

  @Patch('/:id')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Update feedback by id"})
  async updateFeedback(@Param('id') feedbackId: number, @Body() dto: FeedbackDto, @Req() req: any) {
    const roleId = req.user;
    return this.feedbackService.updateFeedback(feedbackId, roleId, dto);
  }

}
