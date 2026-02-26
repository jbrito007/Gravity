import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
    constructor(private prisma: PrismaService) { }

    async getDashboardStats() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const salesToday = await this.prisma.sale.aggregate({
            _sum: { total: true },
            _count: { id: true },
            where: {
                createdAt: {
                    gte: today,
                },
            },
        });

        const totalProducts = await this.prisma.product.count();

        // Assuming low stock threshold is 10 for now, or we can add a field later
        const lowStockCount = await this.prisma.productStock.count({
            where: {
                qty: { lte: 10 }
            }
        });

        return {
            salesToday: salesToday._sum.total || 0,
            transactionsToday: salesToday._count.id || 0,
            totalProducts,
            lowStockCount
        };
    }

    async getSalesReport(startDate: string, endDate: string) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        const sales = await this.prisma.sale.findMany({
            where: {
                createdAt: {
                    gte: start,
                    lte: end,
                },
            },
            include: {
                cashSession: {
                    include: {
                        user: {
                            select: { fullName: true }
                        }
                    }
                },
                details: {
                    include: {
                        product: true
                    }
                },
                payments: true,
                customer: true
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return sales.map(s => ({
            ...s,
            user: { name: s.cashSession?.user?.fullName || 'Unknown' }
        }));
    }

    async getInventoryReport() {
        const products = await this.prisma.product.findMany({
            include: {
                stocks: true
            }
        });

        const reportDetails = products.map(p => {
            const totalQty = p.stocks.reduce((sum, s) => sum + Number(s.qty), 0);
            const cost = Number(p.cost) || 0;
            return {
                id: p.id,
                name: p.name,
                sku: p.sku,
                qty: totalQty,
                cost: cost,
                price: Number(p.price) || 0,
                totalValue: totalQty * cost
            };
        });

        const totalValue = reportDetails.reduce((acc, curr) => acc + curr.totalValue, 0);
        const totalItems = reportDetails.reduce((acc, curr) => acc + curr.qty, 0);

        return {
            totalValue,
            totalItems,
            details: reportDetails
        };
    }

    async getSalesChart(startDate: string, endDate: string) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        // Group sales by day
        const sales = await this.prisma.sale.groupBy({
            by: ['createdAt'],
            _sum: { total: true },
            where: {
                createdAt: { gte: start, lte: end },
                status: 'COMPLETED'
            },
            orderBy: { createdAt: 'asc' }
        });

        // Format for chart: "YYYY-MM-DD", total
        // Note: groupBy on DateTime in Prisma usually returns full timestamps. 
        // For a proper daily chart, we might need raw query or post-processing.
        // Post-processing approach:
        const dailyData = new Map<string, number>();

        // Initialize days
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const dayStr = d.toISOString().split('T')[0];
            dailyData.set(dayStr, 0);
        }

        sales.forEach(s => {
            const dayStr = s.createdAt.toISOString().split('T')[0];
            const current = dailyData.get(dayStr) || 0;
            // Handle Prisma Decimal
            const total = s._sum.total ? (typeof s._sum.total === 'object' && 'toNumber' in s._sum.total ? (s._sum.total as any).toNumber() : Number(s._sum.total)) : 0;
            dailyData.set(dayStr, current + total);
        });

        return Array.from(dailyData.entries()).map(([date, total]) => ({
            date,
            total
        }));
    }

    async getTopProducts(startDate: string, endDate: string) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        const top = await this.prisma.saleDetail.groupBy({
            by: ['productId'],
            _sum: { qty: true, lineTotal: true },
            where: {
                sale: {
                    createdAt: { gte: start, lte: end },
                    status: 'COMPLETED'
                }
            },
            orderBy: {
                _sum: { lineTotal: 'desc' }
            },
            take: 5
        });

        // Fetch product names
        const products = await this.prisma.product.findMany({
            where: { id: { in: top.map(t => t.productId) } },
            select: { id: true, name: true }
        });

        return top.map(t => {
            const p = products.find(prod => prod.id === t.productId);
            const qtyDecimal: any = t._sum.qty || 0;
            const totalDecimal: any = t._sum.lineTotal || 0;

            return {
                name: p?.name || 'Unknown',
                qty: typeof qtyDecimal === 'object' && 'toNumber' in qtyDecimal ? qtyDecimal.toNumber() : Number(qtyDecimal),
                total: typeof totalDecimal === 'object' && 'toNumber' in totalDecimal ? totalDecimal.toNumber() : Number(totalDecimal)
            };
        });
    }
}
