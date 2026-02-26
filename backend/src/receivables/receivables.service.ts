import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';

@Injectable()
export class ReceivablesService {
    constructor(private prisma: PrismaService) { }

    // Get list of customers with pending balance (Sales where paymentMethod = CREDIT and total > paid)
    async findAllDebtors() {
        const sales = await this.prisma.sale.findMany({
            where: {
                paymentMethod: { in: ['CREDIT', 'MIXED'] },
                status: 'COMPLETED'
            },
            include: {
                customer: true,
                payments: true
            }
        });

        const debtorsMap = new Map();

        sales.forEach(sale => {
            if (!sale.customerId) return;

            const totalPaid = sale.payments
                .filter(p => p.method !== 'CREDIT')
                .reduce((sum, p) => sum + Number(p.amount), 0);
            const totalSale = Number(sale.total);
            const pending = totalSale - totalPaid;

            if (pending > 0.01) { // Floating point tolerance
                if (!debtorsMap.has(sale.customerId)) {
                    debtorsMap.set(sale.customerId, {
                        customerId: sale.customerId,
                        customerName: sale.customer?.name || 'Cliente Desconocido',
                        customerPhone: sale.customer?.phone,
                        totalDebt: 0,
                        pendingInvoicesCount: 0
                    });
                }

                const debtor = debtorsMap.get(sale.customerId);
                debtor.totalDebt += pending;
                debtor.pendingInvoicesCount += 1;
            }
        });

        return Array.from(debtorsMap.values());
    }

    // Get details of pending invoices for a specific customer
    async findCustomerDebtDetails(customerId: string) {
        const sales = await this.prisma.sale.findMany({
            where: {
                customerId,
                paymentMethod: { in: ['CREDIT', 'MIXED'] },
                status: 'COMPLETED'
            },
            include: {
                payments: true
            },
            orderBy: {
                createdAt: 'asc' // Oldest debts first
            }
        });

        return sales.map(sale => {
            const totalPaid = sale.payments
                .filter(p => p.method !== 'CREDIT')
                .reduce((sum, p) => sum + Number(p.amount), 0);
            const total = Number(sale.total);
            const pending = total - totalPaid;

            return {
                ...sale,
                totalPaid,
                pending,
                isFullyPaid: pending <= 0.01
            };
        }).filter(s => !s.isFullyPaid);
    }

    async registerPayment(userId: string, dto: CreatePaymentDto) {
        const sale = await this.prisma.sale.findUnique({
            where: { id: dto.saleId },
            include: { payments: true }
        });

        if (!sale) throw new NotFoundException('Venta no encontrada');

        const totalPaid = sale.payments
            .filter(p => p.method !== 'CREDIT')
            .reduce((sum, p) => sum + Number(p.amount), 0);
        const pending = Number(sale.total) - totalPaid;

        if (dto.amount > pending + 0.01) {
            throw new BadRequestException(`El monto excede la deuda pendiente (${pending.toFixed(2)})`);
        }

        const payment = await this.prisma.payment.create({
            data: {
                saleId: dto.saleId,
                amount: dto.amount,
                method: dto.method,
                reference: dto.reference,
                notes: dto.notes,
                createdBy: userId
            }
        });

        return payment;
    }

    async getCustomerStatement(customerId: string) {
        const sales = await this.prisma.sale.findMany({
            where: {
                customerId,
                paymentMethod: { in: ['CREDIT', 'MIXED'] },
                status: 'COMPLETED'
            },
            include: {
                payments: true
            },
            orderBy: { soldAt: 'asc' }
        });

        const movements: any[] = [];

        sales.forEach(sale => {
            // Add Sale as a Debit (Increase Debt)
            movements.push({
                date: sale.soldAt,
                type: 'SALE',
                reference: sale.invoiceNumber,
                debit: Number(sale.total),
                credit: 0,
                balance: 0 // Calculated later
            });

            // Add Payments as Credit (Decrease Debt)
            sale.payments.forEach(payment => {
                movements.push({
                    id: payment.id,
                    date: payment.createdAt,
                    type: 'PAYMENT',
                    reference: payment.reference || 'Pago',
                    debit: 0,
                    credit: Number(payment.amount),
                    method: payment.method,
                    notes: payment.notes,
                    balance: 0, // Calculated later
                });
            });
        });

        // Sort by date absolute
        movements.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        // Calculate running balance
        let balance = 0;
        movements.forEach(m => {
            balance += m.debit - m.credit;
            m.balance = balance;
        });

        return movements;
    }
}
