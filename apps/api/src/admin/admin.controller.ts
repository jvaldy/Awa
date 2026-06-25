import { Body, Controller, Get, Headers, Patch, Post, Param } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import { CreateCategoryDto } from './dto/create-category.dto';
import { AdminService } from './admin.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('shops')
  listShops(@Headers('authorization') authorization?: string) {
    return this.adminService.listShops(authorization);
  }

  @Get('users')
  listUsers(@Headers('authorization') authorization?: string) {
    return this.adminService.listUsers(authorization);
  }

  @Patch('users/:userId/status')
  setUserStatus(
    @Headers('authorization') authorization?: string,
    @Param('userId') userId?: string,
    @Body('status') status?: UserStatus,
  ) {
    return this.adminService.setUserStatus(authorization, userId, status);
  }

  @Get('categories')
  listCategories(@Headers('authorization') authorization?: string) {
    return this.adminService.listCategories(authorization);
  }

  @Post('categories')
  createCategory(@Headers('authorization') authorization?: string, @Body() dto?: CreateCategoryDto) {
    return this.adminService.createCategory(authorization, dto);
  }

  @Get('stats')
  stats(@Headers('authorization') authorization?: string) {
    return this.adminService.stats(authorization);
  }
}

