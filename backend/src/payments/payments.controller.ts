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
  BadRequestException,
  PipeTransform,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from '../dto/payments.dto';
import { ApiOperation } from '@nestjs/swagger';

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
  @ApiOperation({ summary: 'Get payments by client id' })
  async getClientPayments(@Req() req: any) {
    const { id, role } = req.user; //TODO:почему если не выбирать role, то error
    return this.paymentsService.getClientPayments(id);
  }

  @Get('/:id/receipt')
  @ApiOperation({ summary: 'Get payment receipt' })
  async getReceipt(@Param('id') paymentId: string, @Req() req: any) {
    return this.paymentsService.getReceipt(paymentId, req.user.id);
  }

  @Get('/:id/coworking')
  @ApiOperation({ summary: 'Get coworkingId' })
  async getCoworkingId(@Param('id') paymentId: string, @Req() req: any) {
    return this.paymentsService.getCoworkingId(paymentId, req.user.id);
  }

  // @Get('/:id')
  // @UseGuards(IsClientGuard)
  // @ApiOperation({summary:'Get payment by paymentId'})
  // async getClientPaymentById(@Req() req: any, @Param('id') paymentId: string) {
  //   const { roleId, role } = req.user;
  //   return this.paymentsService.getClientPaymentById(roleId, paymentId);
  // }

  @Post('/:id')
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Create payment' })
  async createPayment(
    @Body() dto: CreatePaymentDto,
    @Req() req: any,
    @Param('id', ParseIntPipe) coworkingId: number,
  ) {
    return this.paymentsService.createPayment(req.user.id, dto, coworkingId);
  }

  @Post('/webhook/receive')
  async handleWebhook(@Body() webhookData: any) {
    console.log(webhookData);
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
  @UsePipes(new ValidationPipe())
  @ApiOperation({ summary: 'Cancel rent coworking' })
  async cancelPayment(@Req() req: any, @Param('id') paymentId: string) {
    return this.paymentsService.cancelPayment(req.user.id, paymentId);
  }

  @Get('/availability/:id')
  @ApiOperation({ summary: 'Check time availability' })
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
  @ApiOperation({ summary: 'Generate QR code for payment' })
  async generateQRCode(@Param('id') paymentId: string, @Req() req: any) {
    return this.paymentsService.generateQRCode(paymentId, req.user.id);
  }

  @Post('/validate-qr')
  @ApiOperation({ summary: 'Validate QR code' })
  async validateQRCode(@Body() validationData: { signedData: string }) {
    return this.paymentsService.validateQRCode(validationData.signedData);
  }

  @Post('/validate-code')
  @ApiOperation({ summary: 'Validate access code' })
  async validateAccessCode(@Body() validationData: { accessCode: string }) {
    return this.paymentsService.validateAccessCode(validationData.accessCode);
  }
}
