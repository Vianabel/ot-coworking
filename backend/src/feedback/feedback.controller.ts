import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  Req,
  ValidationPipe,
  UsePipes,
  Delete, Query
} from '@nestjs/common';
import { FeedbackService } from './feedback.service';
import {IsClientGuard} from "../clients/is-client.guard";
import {FeedbackDto} from "./feedback.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('/coworking/:id')
  @ApiOperation({summary:"Get feedbacks by coworking"})
  async getFeedbacksByCoworking(
      @Param('id') coworkingId: number,
      @Query('page') page: number = 1,
      @Query('limit') limit: number = 10
  ) {
    return this.feedbackService.getFeedbacksByCoworking(coworkingId, page, limit);
  }
  @Post('/:id')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Add feedback to coworking by id"})
  async createFeedback(@Body() dto: FeedbackDto, @Req() req: any, @Param('id') coworkingId: number) {
    const roleId = req.user.roleId;
    return this.feedbackService.createFeedback(roleId, dto, coworkingId);
  }

  @Patch('/:id')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:"Update feedback by id"})
  async updateFeedback(@Param('id') feedbackId: number, @Body() dto: FeedbackDto, @Req() req: any) {
    const roleId = req.user.roleId;
    return this.feedbackService.updateFeedback(feedbackId, roleId, dto);
  }

  @Delete('/:id')
  @UseGuards(IsClientGuard)
  @ApiOperation({summary:"Delete feedback by id"})
  async deleteFeedback(@Param('id') feedbackId: number, @Req() req: any) {
    const roleId = req.user.roleId;
    return this.feedbackService.deleteFeedback(feedbackId, roleId);
  }

}
