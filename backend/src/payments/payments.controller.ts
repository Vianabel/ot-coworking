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
  ForbiddenException, ValidationPipe, UsePipes
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { IsClientGuard } from "../clients/is-client.guard";
import { CreatePaymentDto } from "./payments.dto";
import {ApiOperation} from "@nestjs/swagger";

@Controller('payments') //TODO:беда беда
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get('/')
  @UseGuards(IsClientGuard)
  @ApiOperation({summary:'Get payments by client id'})
  async getClientPayments(@Req() req: any) {
    const { roleId, role } = req.user;//TODO:почему если не выбирать role, то error
    return this.paymentsService.getClientPayments(roleId);
  }

  @Post('/:id')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Rent coworking'})
  async createPayment(@Body() dto: CreatePaymentDto, @Req() req: any, @Param('id', new ParseIntPipe()) coworkingId: number) {
    const { roleId } = req.user;
    return this.paymentsService.createPayment(roleId, dto, coworkingId);
  }

  @Post('/webhook')
  async handleWebhook(@Body() webhookData: any) {
    return this.paymentsService.updatePaymentStatus(webhookData);
  }

  @Patch('/')
  @UseGuards(IsClientGuard)
  @UsePipes(new ValidationPipe())
  @ApiOperation({summary:'Cancel rent coworking'})
  async cancelPayment(@Req() req: any,  @Param('id', new ParseIntPipe()) paymentId: string) {
    const roleId = req.user;
    return this.paymentsService.cancelPayment(roleId, paymentId);
  }
}
