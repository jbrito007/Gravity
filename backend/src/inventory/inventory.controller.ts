import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, Query } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) { }

  @Post()
  @Permissions('inventory.manage')
  create(@Body() createInventoryDto: CreateInventoryDto, @Request() req: any) {
    return this.inventoryService.create(createInventoryDto, req.user.userId);
  }

  @Get()
  @Permissions('inventory.manage')
  findAll(@Query() query: any) {
    return this.inventoryService.findAll(query);
  }

  @Get(':id')
  @Permissions('inventory.manage')
  findOne(@Param('id') id: string) {
    return this.inventoryService.findOne(id);
  }

  // Disable Update/Delete endpoints for now as per Service logic
}
