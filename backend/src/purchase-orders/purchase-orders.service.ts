import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';

@Injectable()
export class PurchaseOrdersService {
    constructor(private prisma: PrismaService) { }

    async create(createDto: CreatePurchaseOrderDto, userId: string) {
        try {
            const detailsData = createDto.details.map(d => ({
                productId: d.productId,
                qty: d.quantity,
                unitCost: d.unitCost,
                lineTotal: d.quantity * d.unitCost
            }));

            const subtotal = detailsData.reduce((sum, item) => sum + item.lineTotal, 0);
            const taxTotal = 0;
            const total = subtotal + taxTotal;

            return await this.prisma.purchaseOrder.create({
                data: {
                    supplierId: createDto.supplierId,
                    warehouseId: createDto.warehouseId,
                    expectedDate: createDto.expectedDate ? new Date(createDto.expectedDate).toISOString() : null,
                    notes: createDto.notes,
                    createdBy: userId,
                    status: 'DRAFT',
                    subtotal,
                    taxTotal,
                    total,
                    details: {
                        create: detailsData,
                    },
                },
                include: { details: true },
            });
        } catch (error) {
            console.error('Error creating Purchase Order:', error);
            throw new BadRequestException('Error creating Purchase Order: ' + error.message);
        }
    }

    findAll() {
        return this.prisma.purchaseOrder.findMany({
            include: {
                supplier: true,
                warehouse: true,
                details: {
                    include: {
                        product: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    findOne(id: string) {
        return this.prisma.purchaseOrder.findUnique({
            where: { id },
            include: { supplier: true, warehouse: true, details: { include: { product: true } } },
        });
    }

    async update(id: string, updateDto: any) {
        const po = await this.prisma.purchaseOrder.findUnique({ where: { id } });

        if (!po) {
            throw new BadRequestException('Purchase Order not found');
        }

        if (po.status !== 'DRAFT') {
            throw new BadRequestException('Only DRAFT orders can be updated');
        }

        const { details, ...headerData } = updateDto;

        if (headerData.expectedDate) {
            headerData.expectedDate = new Date(headerData.expectedDate).toISOString();
        }

        return this.prisma.$transaction(async (tx) => {
            // 1. Handle Details if present in update
            if (details && Array.isArray(details)) {
                // Delete existing details
                await tx.purchaseOrderDetail.deleteMany({
                    where: { purchaseOrderId: id }
                });

                // Prepare new details
                const detailsData = details.map((d: any) => ({
                    purchaseOrderId: id,
                    productId: d.productId,
                    qty: d.quantity,
                    unitCost: d.unitCost,
                    lineTotal: d.quantity * d.unitCost
                }));

                // Create new details
                await tx.purchaseOrderDetail.createMany({
                    data: detailsData
                });

                // Calculate totals
                const subtotal = detailsData.reduce((sum, item) => sum + item.lineTotal, 0);
                const taxTotal = 0;
                const total = subtotal + taxTotal;

                // Update header totals
                headerData.subtotal = subtotal;
                headerData.taxTotal = taxTotal;
                headerData.total = total;
            }

            // 2. Update Header
            return tx.purchaseOrder.update({
                where: { id },
                data: headerData,
                include: { details: true }
            });
        });
    }
}
