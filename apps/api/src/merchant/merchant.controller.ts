import { Body, Controller, Post, Headers } from '@nestjs/common';
import { OnboardDto } from './dto/onboard.dto';
import { MerchantService } from './merchant.service';

@Controller('merchant')
export class MerchantController {
  constructor(private readonly merchantService: MerchantService) {}

  @Post('onboard')
  onboard(@Headers('authorization') authorization?: string, @Body() dto?: OnboardDto) {
    return this.merchantService.onboard(authorization, dto);
  }
}

