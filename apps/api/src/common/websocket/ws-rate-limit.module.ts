import { Global, Module } from '@nestjs/common';

import { WsRateLimitService } from './ws-rate-limit.service';

@Global()
@Module({
  providers: [WsRateLimitService],
  exports: [WsRateLimitService],
})
export class WsRateLimitModule {}
