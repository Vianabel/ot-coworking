import {
  Body,
  Controller,
  Post,
  UseGuards,
  Req,
  Patch,
  Get,
  Param,
  ParseIntPipe,
  ForbiddenException, ValidationPipe, UsePipes, Query, BadRequestException, PipeTransform, Delete, UnauthorizedException
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { IsClientGuard } from "../clients/is-client.guard";
import { CreatePaymentDto } from "./payments.dto";
import {ApiOperation} from "@nestjs/swagger";
import { Headers as NestHeaders } from '@nestjs/common';

class ParseISODatePipe implements PipeTransform<string, Date> {
  transform(value: string): Date {
    const d = new Date(value);
    if (isNaN(d.getTime())) throw new BadRequestException('Invalid date');
    return d;
  }
}

@Controller('/payments') //TODO:беда беда
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('/')
  @UseGuards(IsClientGuard)
  @ApiOperation({summary:'Get payments by client id'})
  async getClientPayments(@Req() req: any) {
    const { roleId, role } = req.user;//TODO:почему если не выбирать role, то error
    return this.paymentsService.getClientPayments(roleId);
  }

  @Get('/:id/receipt')
  @UseGuards(IsClientGuard)
  @ApiOperation({ summary: 'Get payment receipt' })
  async getReceipt(
      @Param('id') paymentId: string,
      @Req() req: any
  ) {
    return this.paymentsService.getReceipt(paymentId, req.user.roleId);
  }

  // @Get('/:id')
  // @UseGuards(IsClientGuard)
  // @ApiOperation({summary:'Get payment by paymentId'})
  // async getClientPaymentById(@Req() req: any, @Param('id') paymentId: string) {
  //   const { roleId, role } = req.user;
  //   return this.paymentsService.getClientPaymentById(roleId, paymentId);
  // }

  @Post('/:id')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Create payment'})
  async createPayment(
      @Body() dto: CreatePaymentDto,
      @Req() req: any,
      @Param('id', ParseIntPipe) coworkingId: number
  ) {
    return this.paymentsService.createPayment(req.user.roleId, dto, coworkingId);
  }

  @Post('/webhook/receive')
  async handleWebhook(@Body() webhookData: any) {
    console.log(webhookData)
    return this.paymentsService.handleWebhook(webhookData);
  }

  // @Patch('/')
  // @UseGuards(IsClientGuard)
  // @UsePipes(new ValidationPipe())
  // @ApiOperation({summary:'Cancel rent coworking'})
  // async cancelPayment(@Req() req: any,  @Param('id', new ParseIntPipe()) paymentId: string) {
  //   const roleId = req.user;
  //   return this.paymentsService.cancelPayment(roleId, paymentId);
  // }

  @Patch('/:id/cancel')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Cancel rent coworking'})
  async cancelPayment(
      @Req() req: any,
      @Param('id') paymentId: string
  ) {
    return this.paymentsService.cancelPayment(req.user.roleId, paymentId);
  }

  @Get('/availability/:id')
  @ApiOperation({ summary: 'Check time availability' })
  async checkAvailability(
      @Param('id', ParseIntPipe) coworkingId: number,
      @Query('start') start: string,
      @Query('end') end: string
  ) {
    return this.paymentsService.checkAvailability(
        coworkingId,
        new Date(start),
        new Date(end)
    );
  }
}
