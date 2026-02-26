import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { WarehousesService } from './warehouses.service';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('warehouses')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class WarehousesController {
  constructor(private readonly warehousesService: WarehousesService) { }

  @Post()
  @Permissions('warehouses.create')
  create(@Body() createWarehouseDto: CreateWarehouseDto) {
    return this.warehousesService.create(createWarehouseDto);
  }

  @Get()
  @Permissions('warehouses.read')
  findAll() {
    return this.warehousesService.findAll();
  }

  @Get(':id')
  @Permissions('warehouses.read')
  findOne(@Param('id') id: string) {
    return this.warehousesService.findOne(id);
  }

  @Patch(':id')
  @Permissions('warehouses.update')
  update(@Param('id') id: string, @Body() updateWarehouseDto: UpdateWarehouseDto) {
    return this.warehousesService.update(id, updateWarehouseDto);
  }

  @Get(':id/stock')
  @Permissions('warehouses.read', 'inventory.read', 'products.read')
  getInventory(@Param('id') id: string) {
    return this.warehousesService.getInventory(id);
  }

  @Delete(':id')
  @Permissions('warehouses.delete')
  remove(@Param('id') id: string) {
    return this.warehousesService.remove(id);
  }
}
