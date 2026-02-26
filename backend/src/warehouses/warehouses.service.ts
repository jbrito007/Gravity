import { Injectable } from '@nestjs/common';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WarehousesService {
  constructor(private prisma: PrismaService) { }

  create(createWarehouseDto: CreateWarehouseDto) {
    return this.prisma.warehouse.create({ data: createWarehouseDto });
  }

  findAll() {
    return this.prisma.warehouse.findMany();
  }

  findOne(id: string) {
    return this.prisma.warehouse.findUnique({ where: { id } });
  }

  update(id: string, updateWarehouseDto: UpdateWarehouseDto) {
    return this.prisma.warehouse.update({
      where: { id },
      data: updateWarehouseDto,
    });
  }

  remove(id: string) {
    return this.prisma.warehouse.delete({ where: { id } });
  }

  async getInventory(id: string) {
    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: true,
        stocks: {
          where: { warehouseId: id },
        },
      },
    });

    return products.map((p) => ({
      ...p,
      stock: p.stocks.length > 0 ? p.stocks[0].qty.toNumber() : 0,
    }));
  }
}
