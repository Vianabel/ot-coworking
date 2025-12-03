import { Body, Controller, Post, Req, Get, Param } from '@nestjs/common';
import { QrCodeService } from './qr-code.service';
import { ApiOperation } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { SimpleLog } from '../decorators/log.decorator';

@Controller('qr-code')
export class QrCodeController {
  constructor(
    private readonly qrCodeService: QrCodeService,
    private readonly logger: PinoLogger,
  ) {
    logger.setContext(QrCodeController.name);
  }

  @Get('/:id')
  @SimpleLog()
  @ApiOperation({ summary: 'Получить QR-код платежа' })
  async getQRCode(@Param('id') paymentId: string, @Req() req: any) {
    this.logger.info('Запрос QR-кода платежа', {
      method: 'GET',
      endpoint: `/qr-code/${paymentId}`,
      paymentId,
      userId: req.user?.id,
    });
    return this.qrCodeService.getQRCode(paymentId, req.user.id);
  }

  @Post('/validate-qr')
  @SimpleLog()
  @ApiOperation({ summary: 'Валидировать QR-код' })
  async validateQRCode(@Body() validationData: { signedData: string }) {
    this.logger.info('Валидация QR-кода', {
      method: 'POST',
      endpoint: '/qr-code/validate-qr',
      signedDataLength: validationData.signedData?.length,
    });
    return this.qrCodeService.validateQRCode(validationData.signedData);
  }

  @Post('/validate-code')
  @SimpleLog()
  @ApiOperation({ summary: 'Валидировать код доступа' })
  async validateAccessCode(@Body() validationData: { accessCode: string }) {
    this.logger.info('Валидация кода доступа', {
      method: 'POST',
      endpoint: '/qr-code/validate-code',
      accessCode: '***REDACTED***',
    });
    return this.qrCodeService.validateAccessCode(validationData.accessCode);
  }
}