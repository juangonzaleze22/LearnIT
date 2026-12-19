import { Global, Module } from '@nestjs/common';

import { UsageQuotaService } from './usage-quota.service';

@Global()
@Module({
  providers: [UsageQuotaService],
  exports: [UsageQuotaService],
})
export class UsageModule {}
