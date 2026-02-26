import { Injectable, BadRequestException } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) { }

  async create(createSaleDto: CreateSaleDto, userId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // ... existing transaction code ...
        // 1. Calculate totals
        const totalAmount = createSaleDto.details.reduce(
          (sum, item) => sum + item.quantity * item.unitPrice,
          0,
        );

        // 2. Get next invoice number
        const warehouse = await tx.warehouse.findFirst();
        if (!warehouse) throw new BadRequestException('No se encontró almacén');

        let sequence = await tx.invoiceSequence.findUnique({ where: { warehouseId: warehouse.id } });
        if (!sequence) {
          sequence = await tx.invoiceSequence.create({
            data: { warehouseId: warehouse.id, nextNumber: 1, prefix: 'F' }
          });
        }

        let invoiceNumber = '';
        let isUnique = false;
        let attempts = 0;

        while (!isUnique && attempts < 10) {
          invoiceNumber = `${sequence.prefix}-${String(sequence.nextNumber).padStart(sequence.padding, '0')}`;

          // Check availability
          const existing = await tx.sale.findUnique({ where: { invoiceNumber } });
          if (!existing) {
            isUnique = true;
          } else {
            // Collision found, increment and try again
            sequence = await tx.invoiceSequence.update({
              where: { warehouseId: warehouse.id },
              data: { nextNumber: { increment: 1 } }
            });
            attempts++;
          }
        }

        if (!isUnique) {
          throw new Error('No se pudo generar un número de factura único tras varios intentos.');
        }

        // Increment for the next transaction (if we just used the current one)
        // If we looped, sequence.nextNumber is already pointing to the *next* candidate or the one we just used? 
        // Wait, the update returns the *new* value. 
        // If we loop: 
        // 1. Get seq (next=5). Try F-5. Exists? Yes.
        // 2. Update seq (next=6). Try F-6. Exists? No. Break.
        // We used F-6. The sequence is now 6. 
        // Next time we want 7.
        // So we need to ensure the sequence in DB is at least current + 1.

        await tx.invoiceSequence.update({
          where: { warehouseId: warehouse.id },
          data: { nextNumber: { increment: 1 } }
        });

        // 3. Create Sale
        const cashSession = await tx.cashSession.findFirst({
          where: { userId, closedAt: null }
        });

        if (!cashSession) {
          throw new BadRequestException('Debe abrir caja antes de realizar una venta.');
        }

        const sale = await tx.sale.create({
          data: {
            invoiceNumber,
            warehouseId: warehouse.id,
            cashSessionId: cashSession.id,
            subtotal: totalAmount,
            total: totalAmount,
            details: {
              create: createSaleDto.details.map((d) => ({
                productId: d.productId,
                qty: d.quantity,
                unitPrice: d.unitPrice,
                lineTotal: d.quantity * d.unitPrice,
              })),
            },
            payments: {
              create: createSaleDto.payments.map((p) => ({
                method: p.method,
                amount: p.amount,
                reference: p.reference,
                createdBy: userId,
              })),
            },
            createdBy: userId,
            customerId: createSaleDto.customerId || null,
            paymentMethod: (() => {
              const methods = createSaleDto.payments.map(p => p.method);
              if (methods.includes('CREDIT')) return 'CREDIT';
              if (methods.length > 1) return 'MIXED';
              if (methods.length === 1) return methods[0];
              return 'CASH';
            })()
          },
          include: {
            details: { include: { product: true } },
            payments: true,
            customer: true
          },
        });

        // 4. Update Inventory
        await tx.inventoryMovement.create({
          data: {
            movementType: 'OUT',
            referenceType: 'SALE',
            referenceId: sale.id,
            fromWarehouseId: warehouse.id,
            notes: `Sale ${invoiceNumber}`,
            createdBy: userId,
            details: {
              create: createSaleDto.details.map((d) => ({
                productId: d.productId,
                qty: d.quantity,
              })),
            },
          },
        });

        // 5. Update Stock
        for (const d of createSaleDto.details) {
          await tx.productStock.upsert({
            where: {
              productId_warehouseId: {
                productId: d.productId,
                warehouseId: warehouse.id
              }
            },
            update: { qty: { decrement: d.quantity } },
            create: {
              productId: d.productId,
              warehouseId: warehouse.id,
              qty: -d.quantity
            }
          });
        }

        return sale;
      });
    } catch (error) {
      console.error('Error creating sale:', error);
      throw new BadRequestException(`Error al procesar venta: ${error.message}`);
    }
  }

  findAll() {
    return this.prisma.sale.findMany({
      include: { details: true, payments: true }
    });
  }

  findOne(id: string) {
    return this.prisma.sale.findUnique({
      where: { id },
      include: {
        details: { include: { product: true } },
        payments: true,
        customer: true
      }
    });
  }

  update(id: string, updateSaleDto: UpdateSaleDto) {
    return `This action updates a #${id} sale`;
  }

  remove(id: string) {
    return `This action removes a #${id} sale`;
  }
}


