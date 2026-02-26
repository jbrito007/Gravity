import { Injectable, BadRequestException } from '@nestjs/common';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) { }

  async create(createInventoryDto: CreateInventoryDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      // Determine warehouse fields based on type
      let fromWarehouseId = null;
      let toWarehouseId = null;

      if (createInventoryDto.type === 'IN') {
        toWarehouseId = createInventoryDto.warehouseId;
      } else if (createInventoryDto.type === 'OUT') {
        fromWarehouseId = createInventoryDto.warehouseId;
      } else {
        // ADJUSTMENT, TRANSFER - Defaulting to FROM for now or need better logic
        fromWarehouseId = createInventoryDto.warehouseId;
      }

      // 1. Create the movement header
      const movement = await tx.inventoryMovement.create({
        data: {
          movementType: createInventoryDto.type, // type -> movementType
          referenceType: 'MANUAL',
          fromWarehouseId: fromWarehouseId,
          toWarehouseId: toWarehouseId,
          notes: createInventoryDto.notes,
          createdBy: userId, // userId -> createdBy
          details: {
            create: createInventoryDto.details.map((detail) => ({
              productId: detail.productId,
              qty: detail.quantity, // quantity -> qty
            })),
          },
        },
        include: { details: true },
      });

      // 2. Update ProductStock for each item
      for (const detail of createInventoryDto.details) {
        let quantityChange = detail.quantity;
        if (createInventoryDto.type === 'OUT') {
          quantityChange = -detail.quantity;
        }
        // If IN, positive.

        await tx.productStock.upsert({
          where: {
            productId_warehouseId: {
              productId: detail.productId,
              warehouseId: createInventoryDto.warehouseId,
            },
          },
          update: {
            qty: { increment: quantityChange }, // quantity -> qty
          },
          create: {
            productId: detail.productId,
            warehouseId: createInventoryDto.warehouseId,
            qty: quantityChange, // quantity -> qty
          },
        });
      }

      return movement;
    });
  }

  async findAll(query?: any) {
    const { startDate, endDate, type, warehouseId, productId } = query || {};

    const where: any = {};

    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    } else if (startDate) {
      where.createdAt = { gte: new Date(startDate) };
    } else if (endDate) {
      where.createdAt = { lte: new Date(endDate) };
    }

    if (type) {
      where.movementType = type;
    }

    if (warehouseId) {
      where.OR = [
        { fromWarehouseId: warehouseId },
        { toWarehouseId: warehouseId }
      ];
    }

    if (productId) {
      where.details = {
        some: {
          productId: productId
        }
      };
    }

    const movements = await this.prisma.inventoryMovement.findMany({
      where,
      include: {
        details: {
          include: { product: true }
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Extract IDs
    const userIds = [...new Set(movements.map(m => m.createdBy))];
    const warehouseIds = [...new Set(movements.flatMap(m => [m.fromWarehouseId, m.toWarehouseId].filter(Boolean) as string[]))];

    // Fetch related data
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true, fullName: true }
    });

    const warehouses = await this.prisma.warehouse.findMany({
      where: { id: { in: warehouseIds } },
      select: { id: true, name: true }
    });

    // Map data
    const userMap = new Map(users.map(u => [u.id, u.fullName || u.username]));
    const warehouseMap = new Map(warehouses.map(w => [w.id, w.name]));

    return movements.map(m => ({
      ...m,
      userName: userMap.get(m.createdBy) || 'Desconocido',
      fromWarehouseName: m.fromWarehouseId ? warehouseMap.get(m.fromWarehouseId) : null,
      toWarehouseName: m.toWarehouseId ? warehouseMap.get(m.toWarehouseId) : null,
    }));
  }

  findOne(id: string) {
    return this.prisma.inventoryMovement.findUnique({
      where: { id },
      include: { details: true },
    });
  }

  update(id: string, updateInventoryDto: UpdateInventoryDto) {
    throw new Error('Inventory movements cannot be updated. Create a correction movement instead.');
  }

  remove(id: string) {
    throw new Error('Inventory movements cannot be deleted.');
  }
}
