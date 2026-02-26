import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request } from '@nestjs/common';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) { }

  @Post()
  @Permissions('sales.create')
  create(@Body() createSaleDto: CreateSaleDto, @Request() req: any) {
    return this.salesService.create(createSaleDto, req.user.userId);
  }

  @Get()
  @Permissions('sales.read')
  findAll() {
    return this.salesService.findAll();
  }

  @Get(':id')
  @Permissions('sales.read')
  findOne(@Param('id') id: string) {
    return this.salesService.findOne(id);
  }

  // Sales usually immutable or require specific return process (Credit Note).
  // Leaving standard update/delete disabled or basic for now.
}
