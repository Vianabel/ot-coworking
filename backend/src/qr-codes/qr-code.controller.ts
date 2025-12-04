import { Body, Controller, Post, Req, Get, Param } from '@nestjs/common';
import { QrCodeService } from './qr-code.service';
import { ApiOperation } from '@nestjs/swagger';
import { PinoLogger } from 'nestjs-pino';
import { SimpleLog } from '../decorators/log.decorator';
import { UserRole } from '../decorators/user-role.decorator';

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
  async getQRCode(
    @Param('id') paymentId: string,
    @Req() req: any,
    @UserRole() userRole: string,
  ) {
    this.logger.info('Запрос QR-кода платежа', {
      method: 'GET',
      endpoint: `/qr-code/${paymentId}`,
      paymentId,
      userId: req.user?.id,
      userRole,
    });
    return this.qrCodeService.getQRCode(paymentId, req.user.id, userRole);
  }

  @Post('/validate-qr')
  @SimpleLog()
  @ApiOperation({ summary: 'Валидировать QR-код' })
  async validateQRCode(
    @Body() validationData: { signedData: string },
    @UserRole() userRole: string,
  ) {
    this.logger.info('Валидация QR-кода', {
      method: 'POST',
      endpoint: '/qr-code/validate-qr',
      signedDataLength: validationData.signedData?.length,
      userRole,
    });
    return this.qrCodeService.validateQRCode(
      validationData.signedData,
      userRole,
    );
  }

  @Post('/validate-code')
  @SimpleLog()
  @ApiOperation({ summary: 'Валидировать код доступа' })
  async validateAccessCode(
    @Body() validationData: { accessCode: string },
    @UserRole() userRole: string,
  ) {
    this.logger.info('Валидация кода доступа', {
      method: 'POST',
      endpoint: '/qr-code/validate-code',
      accessCode: '***REDACTED***',
      userRole,
    });
    return this.qrCodeService.validateAccessCode(
      validationData.accessCode,
      userRole,
    );
  }
}
