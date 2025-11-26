import { Body, Controller, Post, Req, Get, Param } from '@nestjs/common';
import { QrCodeService } from '../services/qr-code.service';
import { ApiOperation } from '@nestjs/swagger';

@Controller('qr-code')
export class QrCodeController {
  constructor(private readonly qrCodeService: QrCodeService) {}

  @Get('/:id')
  @ApiOperation({ summary: 'Получить QR-код платежа' })
  async getQRCode(@Param('id') paymentId: string, @Req() req: any) {
    return this.qrCodeService.getQRCode(paymentId, req.user.id);
  }

  @Post('/validate-qr')
  @ApiOperation({ summary: 'Валидировать QR-код' })
  async validateQRCode(@Body() validationData: { signedData: string }) {
    return this.qrCodeService.validateQRCode(validationData.signedData);
  }

  @Post('/validate-code')
  @ApiOperation({ summary: 'Валидировать код доступа' })
  async validateAccessCode(@Body() validationData: { accessCode: string }) {
    return this.qrCodeService.validateAccessCode(validationData.accessCode);
  }
}
