import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('public/products')
  listPublic(
    @Query('q') query?: string,
    @Query('city') city?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.productsService.listPublic(query, city, categoryId);
  }

  @Get('public/products/:shopSlug/:slug')
  getPublic(@Param('shopSlug') shopSlug: string, @Param('slug') slug: string) {
    return this.productsService.getPublicByShopAndSlug(shopSlug, slug);
  }

  @Get('shops/:shopId/products')
  listByShop(@Headers('authorization') authorization?: string, @Param('shopId') shopId?: string) {
    return this.productsService.listByShop(authorization, shopId);
  }

  @Post('shops/:shopId/products')
  create(
    @Headers('authorization') authorization?: string,
    @Param('shopId') shopId?: string,
    @Body() dto?: CreateProductDto,
  ) {
    return this.productsService.create(authorization, shopId, dto);
  }

  @Patch('products/:productId')
  update(
    @Headers('authorization') authorization?: string,
    @Param('productId') productId?: string,
    @Body() dto?: UpdateProductDto,
  ) {
    return this.productsService.update(authorization, productId, dto);
  }

  @Delete('products/:productId')
  remove(@Headers('authorization') authorization?: string, @Param('productId') productId?: string) {
    return this.productsService.remove(authorization, productId);
  }
}

