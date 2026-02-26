import { Injectable, BadRequestException } from '@nestjs/common';
import { CreateCashMovementDto, OpenCashSessionDto, CloseCashSessionDto } from './dto/create-cash.dto';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CashService {
  constructor(private prisma: PrismaService) { }

  async openSession(userId: string, dto: OpenCashSessionDto) {
    const activeSession = await this.prisma.cashSession.findFirst({
      where: { userId, closedAt: null },
    });

    if (activeSession) {
      throw new BadRequestException('El usuario ya tiene una caja abierta');
    }

    // Default to first warehouse if not specified
    const warehouse = await this.prisma.warehouse.findFirst();
    if (!warehouse) throw new BadRequestException('No se encontró definición de almacén');

    return this.prisma.cashSession.create({
      data: {
        userId,
        warehouseId: warehouse.id,
        openingAmount: dto.startingAmount, // Mapped
        status: 'OPEN'
      },
    });
  }

  async closeSession(user: any, dto: CloseCashSessionDto) {
    let activeSession;

    if (dto.sessionId) {
      // Trying to close a specific session
      activeSession = await this.prisma.cashSession.findUnique({
        where: { id: dto.sessionId },
        include: { movements: true },
      });

      if (!activeSession) {
        throw new BadRequestException('Sesión no encontrada');
      }

      if (activeSession.closedAt) {
        throw new BadRequestException('Esta sesión ya está cerrada');
      }

      // Permission Check: Owner OR Admin
      const isOwner = activeSession.userId === user.userId;
      const isAdmin = user.roles && user.roles.includes('Admin');

      if (!isOwner && !isAdmin) {
        throw new BadRequestException('No tienes permiso para cerrar esta caja (Solo el dueño o Admin)');
      }

    } else {
      // Default: Close MY active session
      activeSession = await this.prisma.cashSession.findFirst({
        where: { userId: user.userId, closedAt: null },
        include: { movements: true },
      });

      if (!activeSession) {
        throw new BadRequestException('No hay caja abierta activa');
      }
    }

    const totalIn = activeSession.movements
      .filter(m => m.type === 'IN')
      .reduce((sum, m) => sum + Number(m.amount), 0);

    const totalOut = activeSession.movements
      .filter(m => m.type === 'OUT')
      .reduce((sum, m) => sum + Number(m.amount), 0);

    // Sum all cash payments for sales in this session
    const salesWithCash = await this.prisma.sale.findMany({
      where: { cashSessionId: activeSession.id },
      include: { payments: { where: { method: 'CASH' } } }
    });

    const totalCashSales = salesWithCash.reduce((sum, sale) => {
      const cashPaymentsTotal = sale.payments.reduce((pSum, p) => pSum + Number(p.amount), 0);
      return sum + cashPaymentsTotal;
    }, 0);

    const expectedBalance = Number(activeSession.openingAmount) + totalCashSales + totalIn - totalOut;
    const difference = Number(dto.closingAmount) - expectedBalance;

    return this.prisma.cashSession.update({
      where: { id: activeSession.id },
      data: {
        closedAt: new Date(),
        closingAmountCounted: dto.closingAmount,
        difference: difference,
        expectedCash: expectedBalance,
        status: 'CLOSED'
      },
    });
  }

  async getCurrentSession(userId: string) {
    return this.prisma.cashSession.findFirst({
      where: { userId, closedAt: null },
      include: { movements: true },
    });
  }

  async addMovement(userId: string, dto: CreateCashMovementDto) {
    const activeSession = await this.prisma.cashSession.findFirst({
      where: { userId, closedAt: null },
    });

    if (!activeSession) {
      throw new BadRequestException('No hay caja abierta activa');
    }

    return this.prisma.cashMovement.create({
      data: {
        cashSessionId: activeSession.id, // Fixed: sessionId -> cashSessionId based on schema? Check schema.
        type: dto.type,
        amount: dto.amount,
        reason: dto.reason,
        createdBy: userId
      },
    });
  }

  async findAll(userId?: string, date?: string) {
    const where: any = {};

    if (userId) {
      where.userId = userId;
    }

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);

      where.openedAt = {
        gte: start,
        lte: end
      };
    }

    return this.prisma.cashSession.findMany({
      where,
      orderBy: { openedAt: 'desc' },
      include: { user: true }
    });
  }

  async getReport(id: string) {
    const session = await this.prisma.cashSession.findUnique({
      where: { id },
      include: {
        user: true,
        warehouse: true,
        movements: true,
        sales: {
          include: {
            payments: true,
            customer: true,
            details: {
              include: {
                product: true
              }
            }
          }
        }
      }
    });

    if (!session) throw new BadRequestException('Sesión no encontrada');

    const salesByMethod: Record<string, number> = {};
    let totalSales = 0;

    session.sales.forEach(sale => {
      sale.payments.forEach(payment => {
        const method = payment.method;
        const amount = Number(payment.amount);
        salesByMethod[method] = (salesByMethod[method] || 0) + amount;
        totalSales += amount;
      });
    });

    const cashIn = session.movements
      .filter(m => m.type === 'IN')
      .reduce((sum, m) => sum + Number(m.amount), 0);

    const cashOut = session.movements
      .filter(m => m.type === 'OUT')
      .reduce((sum, m) => sum + Number(m.amount), 0);

    return {
      session,
      salesByMethod,
      totalSales,
      cashIn,
      cashOut,
      expectedCash: Number(session.openingAmount) + (salesByMethod['CASH'] || 0) + cashIn - cashOut
    };
  }
}
