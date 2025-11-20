import {
  Body,
  Controller,
  Post,
  Req,
  Patch,
  Get,
  Param,
  ParseIntPipe,
  ValidationPipe,
  UsePipes,
  Query,
} from '@nestjs/common';
import { PaymentsService } from '../services/payments.service';
import { CreatePaymentDto } from '../dto/payments.dto';
import { ApiOperation } from '@nestjs/swagger';

@Controller('/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('')
  @ApiOperation({ summary: 'Получить платежи пользователя' })
  async getUserPayments(@Req() req: any) {
    return this.paymentsService.getUserPayments(req.user.id);
  }

  @Get('/:id/receipt')
  @ApiOperation({ summary: 'Получить чек по ID платежа' })
  async getReceipt(@Param('id') paymentId: string, @Req() req: any) {
    return this.paymentsService.getReceipt(paymentId, req.user.id);
  }

  @Get('/:id/coworking')
  @ApiOperation({ summary: 'Получить ID коворкинга по платежу' })
  async getCoworkingByPayment(@Param('id') paymentId: string, @Req() req: any) {
    return this.paymentsService.getCoworkingByPayment(paymentId, req.user.id);
  }

  @Post('/:id')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Создать платеж для коворкинга' })
  async createPayment(
    @Body() dto: CreatePaymentDto,
    @Req() req: any,
    @Param('id', ParseIntPipe) coworkingId: number,
  ) {
    return this.paymentsService.createPayment(req.user.id, dto, coworkingId);
  }

  @Post('/webhook/receive')
  async handleWebhook(@Body() webhookData: any) {
    return this.paymentsService.handleWebhook(webhookData);
  }

  @Patch('/:id/cancel')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Отменить платеж' })
  async cancelPayment(@Req() req: any, @Param('id') paymentId: string) {
    return this.paymentsService.cancelPayment(req.user.id, paymentId);
  }

  @Get('/availability/:id')
  @ApiOperation({ summary: 'Проверить доступность коворкинга' })
  async checkAvailability(
    @Param('id', ParseIntPipe) coworkingId: number,
    @Query('start') start: string,
    @Query('end') end: string,
  ) {
    return this.paymentsService.checkAvailability(
      coworkingId,
      new Date(start),
      new Date(end),
    );
  }

  @Get('/:id/qr-code')
  @ApiOperation({ summary: 'Получить QR-код платежа' })
  async getQRCode(@Param('id') paymentId: string, @Req() req: any) {
    return this.paymentsService.getQRCode(paymentId, req.user.id);
  }

  @Post('/validate-qr')
  @ApiOperation({ summary: 'Валидировать QR-код' })
  async validateQRCode(@Body() validationData: { signedData: string }) {
    return this.paymentsService.validateQRCode(validationData.signedData);
  }

  @Post('/validate-code')
  @ApiOperation({ summary: 'Валидировать код доступа' })
  async validateAccessCode(@Body() validationData: { accessCode: string }) {
    return this.paymentsService.validateAccessCode(validationData.accessCode);
  }
}
