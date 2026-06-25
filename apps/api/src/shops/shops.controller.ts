import { Body, Controller, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { ShopStatus } from '@prisma/client';
import { CreateShopDto } from './dto/create-shop.dto';
import { UpdateShopDto } from './dto/update-shop.dto';
import { ShopsService } from './shops.service';

@Controller()
export class ShopsController {
  constructor(private readonly shopsService: ShopsService) {}

  @Get('shops/mine')
  mine(@Headers('authorization') authorization?: string) {
    return this.shopsService.mine(authorization);
  }

  @Post('shops')
  create(@Headers('authorization') authorization?: string, @Body() dto?: CreateShopDto) {
    return this.shopsService.create(authorization, dto);
  }

  @Patch('shops/:shopId')
  update(
    @Headers('authorization') authorization?: string,
    @Param('shopId') shopId?: string,
    @Body() dto?: UpdateShopDto,
  ) {
    return this.shopsService.update(authorization, shopId, dto);
  }

  @Get('public/shops')
  listPublic() {
    return this.shopsService.listPublic();
  }

  @Get('public/shops/:slug')
  getPublic(@Param('slug') slug: string) {
    return this.shopsService.getPublicBySlug(slug);
  }

  @Patch('admin/shops/:shopId/status')
  status(
    @Headers('authorization') authorization?: string,
    @Param('shopId') shopId?: string,
    @Body('status') status?: ShopStatus,
  ) {
    return this.shopsService.status(authorization, shopId, status);
  }
}

