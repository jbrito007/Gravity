import { Controller, Get, Post, Body, Patch, Param, UseGuards, Request } from '@nestjs/common';
import { PurchaseOrdersService } from './purchase-orders.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('purchase-orders')
@UseGuards(JwtAuthGuard) // Add RolesGuard if needed
export class PurchaseOrdersController {
    constructor(private readonly purchaseOrdersService: PurchaseOrdersService) { }

    @Post()
    create(@Body() createDto: CreatePurchaseOrderDto, @Request() req: any) {
        return this.purchaseOrdersService.create(createDto, req.user.userId);
    }

    @Get()
    findAll() {
        return this.purchaseOrdersService.findAll();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.purchaseOrdersService.findOne(id);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() updateDto: any) {
        return this.purchaseOrdersService.update(id, updateDto);
    }
}
