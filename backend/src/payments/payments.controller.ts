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
import { PaymentsService } from './payments.service';
import { CreatePaymentDto, ExtendRentalDto } from '../dto/payments.dto';
import { ApiOperation } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { SimpleLog } from '../decorators/log.decorator';
import { UserRole } from '../decorators/user-role.decorator';

@Controller('/payments')
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(PaymentsController.name);
  }

  @Get('')
  @SimpleLog()
  @ApiOperation({ summary: 'Получить аренды пользователя' })
  async getUserPayments(
    @Req() req: any,
    @UserRole() userRole: string,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 12,
    @Query('isCurrent') isCurrent?: string,
    @Query('search') search?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    const filters: any = {};
    if (isCurrent !== undefined) filters.isCurrent = isCurrent === 'true';
    if (search) filters.search = search;
    if (dateFrom) filters.dateFrom = new Date(dateFrom);
    if (dateTo) filters.dateTo = new Date(dateTo);

    return this.paymentsService.getUserPayments(
      req.user.id,
      userRole,
      page,
      pageSize,
      filters,
    );
  }

  @Get('/:id/receipt')
  @SimpleLog()
  @ApiOperation({ summary: 'Получить чек по ID платежа' })
  async getReceipt(
    @Param('id') paymentId: string,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Получение чека', {
      method: 'GET',
      endpoint: `/payments/${paymentId}/receipt`,
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.paymentsService.getReceipt(paymentId, req.user.id, userRole);
  }

  @Get('/:id/coworking')
  @SimpleLog()
  @ApiOperation({ summary: 'Получить ID коворкинга по платежу' })
  async getCoworkingByPayment(
    @Param('id') paymentId: string,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Получение коворкинга по платежу', {
      method: 'GET',
      endpoint: `/payments/${paymentId}/coworking`,
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.paymentsService.getCoworkingByPayment(
      paymentId,
      req.user.id,
      userRole,
    );
  }

  @Post('/:id')
  @UsePipes(new ValidationPipe())
  @SimpleLog()
  @ApiOperation({ summary: 'Создать платеж для коворкинга' })
  async createPayment(
    @Body() dto: CreatePaymentDto,
    @Req() req: any,
    @Param('id', ParseIntPipe) coworkingId: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Создание платежа', {
      method: 'POST',
      endpoint: `/payments/${coworkingId}`,
      coworkingId,
      userId: req.user?.id,
      userRole,
      timeStart: dto.timeStart,
      timeEnd: dto.timeEnd,
    });
    return this.paymentsService.createPayment(
      req.user.id,
      dto,
      coworkingId,
      userRole,
    );
  }

  @Post('/webhook/receive')
  @SimpleLog()
  async handleWebhook(@Body() webhookData: any, @UserRole() userRole: string) {
    this.logger.info('Обработка вебхука', {
      method: 'POST',
      endpoint: '/payments/webhook/receive',
      event: webhookData.event,
      objectId: webhookData.object?.id,
      userRole,
    });
    return this.paymentsService.handleWebhook(webhookData, userRole);
  }

  @Patch('/:id/cancel')
  @UsePipes(new ValidationPipe())
  @SimpleLog()
  @ApiOperation({ summary: 'Отменить платеж' })
  async cancelPayment(
    @Req() req: any,
    @Param('id') paymentId: string,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Отмена платежа', {
      method: 'PATCH',
      endpoint: `/payments/${paymentId}/cancel`,
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.paymentsService.cancelPayment(req.user.id, paymentId, userRole);
  }

  @Get('/availability/:id')
  @SimpleLog()
  @ApiOperation({ summary: 'Проверить доступность коворкинга' })
  async checkAvailability(
    @Param('id', ParseIntPipe) coworkingId: number,
    @Query('start') start: string,
    @Query('end') end: string,
    @UserRole() userRole: string,
    @Query('excludeRentalId') excludeRentalId?: string,
  ) {
    this.logger.info('Проверка доступности коворкинга', {
      method: 'GET',
      endpoint: `/payments/availability/${coworkingId}`,
      coworkingId,
      start,
      end,
      excludeRentalId,
      userRole,
    });
    return this.paymentsService.checkAvailability(
      coworkingId,
      new Date(start),
      new Date(end),
      userRole,
      excludeRentalId ? parseInt(excludeRentalId, 10) : undefined,
    );
  }

  @Get('/availability-dates/:id')
  @SimpleLog()
  @ApiOperation({ summary: 'Получить доступные даты для бронирования' })
  async getAvailableDates(
    @Param('id', ParseIntPipe) coworkingId: number,
    @Query('start') start: string,
    @Query('end') end: string,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Получение доступных дат', {
      method: 'GET',
      endpoint: `/payments/availability-dates/${coworkingId}`,
      coworkingId,
      start,
      end,
      userRole,
    });
    return this.paymentsService.getAvailableDates(
      coworkingId,
      new Date(start),
      new Date(end),
      userRole,
    );
  }

  @Post('/:id/extend')
  @UsePipes(new ValidationPipe())
  @SimpleLog()
  @ApiOperation({ summary: 'Продлить аренду' })
  async extendRental(
    @Param('id') paymentId: string,
    @Body() dto: ExtendRentalDto,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Продление аренды', {
      method: 'POST',
      endpoint: `/payments/${paymentId}/extend`,
      paymentId,
      userId: req.user?.id,
      userRole,
      newEndTime: dto.newEndTime,
    });
    return this.paymentsService.extendRental(
      req.user.id,
      paymentId,
      dto,
      userRole,
    );
  }
}
