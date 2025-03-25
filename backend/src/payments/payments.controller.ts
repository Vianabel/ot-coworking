import {Body, Controller, Post, UseGuards, Req, Patch, Get} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import {IsClientGuard} from "../clients/is-client.guard";
import {CancelPaymentDto, CreatePaymentDto} from "./payment.dto";

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('/')
  @UseGuards(IsClientGuard)
  async createPayment(@Body() dto: CreatePaymentDto, @Req() req: any) {
    const userId = req.userId;
    return this.paymentsService.createPayment(userId, dto);
  }

  @Patch('/')
  @UseGuards(IsClientGuard)
  async cancelPayment(@Body() dto: CancelPaymentDto) {
    return this.paymentsService.cancelPayment(dto.paymentId);
  }

  @Get('/')
  @UseGuards(IsClientGuard)
  async getClientPayments(@Req() req: any) {
    const userId = req.userId;
    return this.paymentsService.getClientPayments(userId);
  }
}
