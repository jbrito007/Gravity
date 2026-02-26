import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
// We can use inventory permissions or create specific ones. Using inventory.manage for now as per seed.ts common usage or create new ones?
// Seed.ts has inventory.manage. Let's assume administrative access for now.
// Actually, let's use a generic 'suppliers.manage' if we updated seed, otherwise 'inventory.manage'.
// Checking seed.ts previously, I don't recall suppliers specific permissions.
// Let's stick to 'inventory.manage' for simplicity or add 'suppliers.manage'.
// To be safe and consistent with previous granular changes, I'll use 'inventory.manage' which is likely existing for admins.
// Wait, I previously used granular 'products.create' etc.
// Let's use 'inventory.manage' for all supplier operations for now to avoid seed issues unless I update seed.

import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('suppliers')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class SuppliersController {
    constructor(private readonly suppliersService: SuppliersService) { }

    @Post()
    @Permissions('suppliers.create')
    create(@Body() createSupplierDto: CreateSupplierDto) {
        return this.suppliersService.create(createSupplierDto);
    }

    @Get()
    @Permissions('suppliers.read')
    findAll() {
        return this.suppliersService.findAll();
    }

    @Get(':id')
    @Permissions('suppliers.read')
    findOne(@Param('id') id: string) {
        return this.suppliersService.findOne(id);
    }

    @Patch(':id')
    @Permissions('suppliers.update')
    update(@Param('id') id: string, @Body() updateSupplierDto: UpdateSupplierDto) {
        return this.suppliersService.update(id, updateSupplierDto);
    }

    @Delete(':id')
    @Permissions('suppliers.delete')
    remove(@Param('id') id: string) {
        return this.suppliersService.remove(id);
    }
}
