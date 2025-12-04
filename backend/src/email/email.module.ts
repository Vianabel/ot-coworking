import { Module } from '@nestjs/common';
import { EmailService } from './email.service';
import { MetricsModule } from '../metrics/metrics.module';

@Module({
  providers: [EmailService],
  exports: [EmailService],
  imports: [MetricsModule],
})
export class EmailModule {}
