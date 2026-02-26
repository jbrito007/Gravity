import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';

@Injectable()
export class PurchasesService {
    constructor(private prisma: PrismaService) { }

    async create(createPurchaseDto: CreatePurchaseDto, userId: string) {
        return this.prisma.$transaction(async (tx) => {
            // 1. Validate Warehouse
            let warehouse;
            if (createPurchaseDto.warehouseId) {
                warehouse = await tx.warehouse.findUnique({ where: { id: createPurchaseDto.warehouseId } });
            } else {
                warehouse = await tx.warehouse.findFirst();
            }

            if (!warehouse) throw new BadRequestException('No warehouse found');

            // 2. Calculate Totals
            let subtotal = 0;
            let taxTotal = 0;
            let total = 0;

            const detailsData = createPurchaseDto.details.map(d => {
                const lineSubtotal = d.quantity * d.unitCost;
                const lineTax = lineSubtotal * (Number(d.taxRate || 0) / 100);
                const lineTotal = lineSubtotal + lineTax;

                subtotal += lineSubtotal;
                taxTotal += lineTax;
                total += lineTotal;

                return {
                    productId: d.productId,
                    qty: d.quantity,
                    unitCost: d.unitCost,
                    taxRate: d.taxRate || 0,
                    lineTotal: lineTotal,
                    discount: 0
                };
            });

            // 3. Create Purchase Header
            const purchase = await tx.purchase.create({
                data: {
                    supplierId: createPurchaseDto.supplierId,
                    warehouseId: warehouse.id,
                    status: 'CONFIRMED', // Auto-confirm for now
                    invoiceNumber: createPurchaseDto.invoiceNumber,
                    subtotal,
                    taxTotal,
                    total,
                    createdBy: userId,
                    details: {
                        create: detailsData
                    }
                },
                include: { details: true }
            });

            // 4. Update Stock & Create Inventory Movement
            // Create ONE movement for the whole purchase
            const movement = await tx.inventoryMovement.create({
                data: {
                    movementType: 'IN',
                    referenceType: 'PURCHASE',
                    referenceId: purchase.id,
                    toWarehouseId: warehouse.id,
                    notes: `Purchase Invoice: ${createPurchaseDto.invoiceNumber || 'N/A'}`,
                    createdBy: userId,
                    details: {
                        create: detailsData.map(d => ({
                            productId: d.productId,
                            qty: d.qty,
                            cost: d.unitCost
                        }))
                    }
                }
            });

            // Update Stock Levels
            for (const d of detailsData) {
                await tx.productStock.upsert({
                    where: {
                        productId_warehouseId: {
                            productId: d.productId,
                            warehouseId: warehouse.id
                        }
                    },
                    update: {
                        qty: { increment: d.qty }
                    },
                    create: {
                        productId: d.productId,
                        warehouseId: warehouse.id,
                        qty: d.qty
                    }
                });

                // Optional: Update Product Cost (Weighted Average or Last Cost)
                // Updating Last Cost for simplicity
                await tx.product.update({
                    where: { id: d.productId },
                    data: { cost: d.unitCost }
                });
            }

            // 5. Update Purchase Order Status if linked
            // 5. Update Purchase Order Status if linked
            if (createPurchaseDto.purchaseOrderId) {
                const po = await tx.purchaseOrder.findUnique({
                    where: { id: createPurchaseDto.purchaseOrderId }
                });

                if (po) {
                    await tx.purchaseOrder.update({
                        where: { id: createPurchaseDto.purchaseOrderId },
                        data: { status: 'COMPLETED' }
                    });
                }
            }

            return purchase;
        });
    }

    findAll() {
        return this.prisma.purchase.findMany({
            include: { supplier: true, details: true },
            orderBy: { createdAt: 'desc' }
        });
    }

    findOne(id: string) {
        return this.prisma.purchase.findUnique({
            where: { id },
            include: { supplier: true, details: { include: { product: true } } }
        });
    }
}
