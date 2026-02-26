import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
// Using generic permissions for now, can be specific 'reports.view' later
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class ReportsController {
    constructor(private readonly reportsService: ReportsService) { }

    @Get('dashboard')
    @Permissions('sales.create') // Assuming cashiers/admins can see basic dashboard or maybe just admins? Let's use basic valid permission for now.
    dashboard() {
        return this.reportsService.getDashboardStats();
    }

    @Get('sales')
    @Permissions('sales.create')
    salesReport(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
        return this.reportsService.getSalesReport(startDate || new Date().toISOString(), endDate || new Date().toISOString());
    }

    @Get('inventory')
    @Permissions('inventory.read')
    inventoryReport() {
        return this.reportsService.getInventoryReport();
    }

    @Get('sales-chart')
    @Permissions('sales.read')
    salesChart(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
        return this.reportsService.getSalesChart(startDate || new Date().toISOString(), endDate || new Date().toISOString());
    }

    @Get('top-products')
    @Permissions('sales.read')
    topProducts(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
        return this.reportsService.getTopProducts(startDate || new Date().toISOString(), endDate || new Date().toISOString());
    }
}
