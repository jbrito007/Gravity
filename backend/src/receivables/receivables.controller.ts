import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ReceivablesService } from './receivables.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('receivables')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class ReceivablesController {
    constructor(private readonly receivablesService: ReceivablesService) { }

    @Get()
    @Permissions('sales.read') // Or specific receivables.read
    findAllDebtors() {
        return this.receivablesService.findAllDebtors();
    }

    @Get(':customerId/details')
    @Permissions('sales.read')
    findCustomerDebtDetails(@Param('customerId') customerId: string) {
        return this.receivablesService.findCustomerDebtDetails(customerId);
    }

    @Get(':customerId/statement')
    @Permissions('sales.read')
    getCustomerStatement(@Param('customerId') customerId: string) {
        return this.receivablesService.getCustomerStatement(customerId);
    }

    @Post('pay')
    @Permissions('sales.create') // Registering payment is like creating a sale transaction
    registerPayment(@Request() req: any, @Body() createPaymentDto: CreatePaymentDto) {
        return this.receivablesService.registerPayment(req.user.userId, createPaymentDto);
    }
}
