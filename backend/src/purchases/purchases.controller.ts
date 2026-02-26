import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('purchases')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class PurchasesController {
    constructor(private readonly purchasesService: PurchasesService) { }

    @Post()
    @Permissions('inventory.manage')
    create(@Body() createPurchaseDto: CreatePurchaseDto, @Request() req: any) {
        return this.purchasesService.create(createPurchaseDto, req.user.userId);
    }

    @Get()
    @Permissions('inventory.read')
    findAll() {
        return this.purchasesService.findAll();
    }

    @Get(':id')
    @Permissions('inventory.read')
    findOne(@Param('id') id: string) {
        return this.purchasesService.findOne(id);
    }
}
