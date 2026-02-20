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
import { PaymentOrchestratorService } from './services/payment-orchestrator.service';
import { MultiDayExtensionService } from './services/multi-day-extension.service';
import { AvailabilityService } from './services/availability.service';
import { WebhookHandlerService } from './services/webhook-handler.service';
import { ReceiptService } from './services/receipt.service';
import { RentalOrchestratorService } from './services/rental-orchestrator.service';
import { RefundService } from './services/refund.service';
import {
  CreatePaymentDto,
  CreateMultiDayRentalDto,
  ExpandBackwardRentalDto,
  ExtendRentalDto,
  ExtendRentalForDayDto,
  ExpandBackwardRentalForDayDto,
  PartialRefundDto,
} from '../dto/payments.dto';
import { ApiOperation } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { SimpleLog } from '../decorators/log.decorator';
import { UserRole } from '../decorators/user-role.decorator';

@Controller('/payments')
export class PaymentsController {
  constructor(
    private readonly paymentOrchestrator: PaymentOrchestratorService,
    private readonly multiDayExtension: MultiDayExtensionService,
    private readonly availabilityService: AvailabilityService,
    private readonly webhookHandler: WebhookHandlerService,
    private readonly receiptService: ReceiptService,
    private readonly rentalOrchestrator: RentalOrchestratorService,
    private readonly refundService: RefundService,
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

    return this.rentalOrchestrator.getUserRentals(
      req.user.id,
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
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.receiptService.getReceipt(paymentId, req.user.id);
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
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.rentalOrchestrator.getCoworkingByPayment(
      paymentId,
      req.user.id,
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
      coworkingId,
      userId: req.user?.id,
      userRole,
    });
    return this.paymentOrchestrator.createPayment(
      req.user.id,
      dto,
      coworkingId,
    );
  }

  @Post('/multi-day/:id')
  @UsePipes(new ValidationPipe())
  @SimpleLog()
  @ApiOperation({ summary: 'Создать мульти-дневную аренду' })
  async createMultiDayRental(
    @Body() dto: CreateMultiDayRentalDto,
    @Req() req: any,
    @Param('id', ParseIntPipe) coworkingId: number,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Создание мульти-дневной аренды', {
      coworkingId,
      userId: req.user?.id,
      userRole,
      datesCount: dto.dates.length,
    });
    return this.paymentOrchestrator.createMultiDayRental(
      req.user.id,
      dto,
      coworkingId,
    );
  }

  @Post('/availability-range/:id')
  @SimpleLog()
  @ApiOperation({ summary: 'Проверить доступность диапазона дат с конкретным временем' })
  async checkAvailabilityForDateRange(
    @Param('id', ParseIntPipe) coworkingId: number,
    @Body() body: { dates: string[]; timeStart: number; timeEnd: number },
    @UserRole() userRole: string,
  ) {
    this.logger.info('Проверка доступности диапазона дат', {
      coworkingId,
      dates: body.dates,
      timeStart: body.timeStart,
      timeEnd: body.timeEnd,
      userRole,
    });
    return this.availabilityService.checkAvailabilityForDateRange(
      coworkingId,
      body.dates.map((d) => new Date(d)),
      body.timeStart,
      body.timeEnd,
    );
  }

  @Post('/:id/partial-refund')
  @UsePipes(new ValidationPipe())
  @SimpleLog()
  @ApiOperation({ summary: 'Частичный возврат за мульти-дневную аренду' })
  async requestPartialRefund(
    @Req() req: any,
    @Param('id') paymentId: string,
    @Body() dto: PartialRefundDto,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Запрос на частичный возврат', {
      paymentId,
      userId: req.user?.id,
      userRole,
      cancellationDate: dto.cancellationDate,
    });
    return this.refundService.processPartialRefund(
      req.user.id,
      paymentId,
      dto.cancellationDate,
    );
  }

  @Post('/webhook/receive')
  @SimpleLog()
  async handleWebhook(@Body() webhookData: any, @UserRole() userRole: string) {
    this.logger.info('Обработка вебхука', {
      event: webhookData.event,
      objectId: webhookData.object?.id,
      userRole,
    });
    return this.webhookHandler.handleWebhook(webhookData);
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
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.paymentOrchestrator.cancelPayment(req.user.id, paymentId);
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
      coworkingId,
      start,
      end,
      excludeRentalId,
      userRole,
    });
    return this.availabilityService.checkAvailability(
      coworkingId,
      new Date(start),
      new Date(end),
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
      coworkingId,
      start,
      end,
      userRole,
    });
    return this.availabilityService.getAvailableDates(
      coworkingId,
      new Date(start),
      new Date(end),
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
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.paymentOrchestrator.extendRental(req.user.id, paymentId, dto);
  }

  @Post('/:id/expand-backward')
  @UsePipes(new ValidationPipe())
  @SimpleLog()
  @ApiOperation({ summary: 'Расширить аренду назад (начать раньше)' })
  async expandBackwardRental(
    @Param('id') paymentId: string,
    @Body() dto: ExpandBackwardRentalDto,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Расширение аренды назад', {
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.paymentOrchestrator.expandBackwardRental(
      req.user.id,
      paymentId,
      dto,
    );
  }

  @Post('/:id/extend-day')
  @UsePipes(new ValidationPipe())
  @SimpleLog()
  @ApiOperation({ summary: 'Продлить конкретный день мульти-аренды' })
  async extendRentalForDay(
    @Param('id') paymentId: string,
    @Body() dto: ExtendRentalForDayDto,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Продление дня мульти-аренды', {
      paymentId,
      userId: req.user?.id,
      userRole,
      date: dto.date,
    });
    // Извлекаем час из newEndTime (часы по Москве)
    const newEndHour = dto.newEndTime.getUTCHours() + 3 + dto.newEndTime.getUTCMinutes() / 60;
    return this.multiDayExtension.extendDay(
      req.user.id,
      paymentId,
      dto.date,
      newEndHour,
    );
  }

  @Post('/:id/expand-backward-day')
  @UsePipes(new ValidationPipe())
  @SimpleLog()
  @ApiOperation({ summary: 'Расширить конкретный день мульти-аренды назад' })
  async expandBackwardRentalForDay(
    @Param('id') paymentId: string,
    @Body() dto: ExpandBackwardRentalForDayDto,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Расширение дня мульти-аренды назад', {
      paymentId,
      userId: req.user?.id,
      userRole,
      date: dto.date,
    });
    // Извлекаем час из newStartTime (часы по Москве)
    const newStartHour = dto.newStartTime.getUTCHours() + 3 + dto.newStartTime.getUTCMinutes() / 60;
    return this.multiDayExtension.expandBackward(
      req.user.id,
      paymentId,
      dto.date,
      newStartHour,
    );
  }
}
