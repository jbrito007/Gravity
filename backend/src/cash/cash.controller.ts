import { Controller, Get, Post, Body, Patch, Param, Delete, Request, UseGuards, Query } from '@nestjs/common';
import { CashService } from './cash.service';
import { CreateCashMovementDto, OpenCashSessionDto, CloseCashSessionDto } from './dto/create-cash.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';

@Controller('cash')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class CashController {
  constructor(private readonly cashService: CashService) { }

  @Post('open')
  @Permissions('cash.open')
  openSession(@Request() req: any, @Body() dto: OpenCashSessionDto) {
    return this.cashService.openSession(req.user.userId, dto);
  }

  @Post('close')
  @Permissions('cash.close')
  closeSession(@Request() req: any, @Body() dto: CloseCashSessionDto) {
    return this.cashService.closeSession(req.user, dto);
  }

  @Get('current')
  @Permissions('cash.read')
  getCurrentSession(@Request() req: any) {
    return this.cashService.getCurrentSession(req.user.userId);
  }

  @Post('movement')
  @Permissions('cash.move')
  addMovement(@Request() req: any, @Body() dto: CreateCashMovementDto) {
    return this.cashService.addMovement(req.user.userId, dto);
  }

  @Get()
  @Permissions('cash.read')
  findAll(@Query('userId') userId?: string, @Query('date') date?: string) {
    return this.cashService.findAll(userId, date);
  }

  @Get(':id/report')
  @Permissions('cash.read')
  getReport(@Param('id') id: string) {
    return this.cashService.getReport(id);
  }
}
