import {Body, Controller, Post, UseGuards, Req, Patch, Get} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import {IsClientGuard} from "../clients/is-client.guard";
import {CancelPaymentDto, CreatePaymentDto} from "./payments.dto";

@Controller('payments') //TODO:беда беда
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('/')
  @UseGuards(IsClientGuard)
  async getClientPayments(@Req() req: any) {
    const roleId = req.user;
    return this.paymentsService.getClientPayments(roleId);
  }

  @Post('/')
  @UseGuards(IsClientGuard)
  async createPayment(@Body() dto: CreatePaymentDto, @Req() req: any) {
    const roleId = req.user;
    return this.paymentsService.createPayment(roleId, dto);
  }

  @Patch('/')
  @UseGuards(IsClientGuard)
  async cancelPayment(@Body() dto: CancelPaymentDto, @Req() req: any) {
    const roleId = req.user;
    return this.paymentsService.cancelPayment(roleId, dto.paymentId);
  }
}
