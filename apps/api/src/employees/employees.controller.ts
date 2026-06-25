import { Body, Controller, Delete, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { EmployeesService } from './employees.service';

@Controller('shops/:shopId/employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  list(@Headers('authorization') authorization?: string, @Param('shopId') shopId?: string) {
    return this.employeesService.list(authorization, shopId);
  }

  @Post()
  create(
    @Headers('authorization') authorization?: string,
    @Param('shopId') shopId?: string,
    @Body() dto?: CreateEmployeeDto,
  ) {
    return this.employeesService.create(authorization, shopId, dto);
  }

  @Patch(':userId')
  update(
    @Headers('authorization') authorization?: string,
    @Param('shopId') shopId?: string,
    @Param('userId') userId?: string,
    @Body() dto?: UpdateEmployeeDto,
  ) {
    return this.employeesService.update(authorization, shopId, userId, dto);
  }

  @Delete(':userId')
  remove(
    @Headers('authorization') authorization?: string,
    @Param('shopId') shopId?: string,
    @Param('userId') userId?: string,
  ) {
    return this.employeesService.remove(authorization, shopId, userId);
  }
}

