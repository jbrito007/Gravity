import { Injectable } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) { }

  create(createProductDto: CreateProductDto) {
    return this.prisma.product.create({ data: createProductDto });
  }

  async findAll() {
    const products = await this.prisma.product.findMany({
      include: {
        category: true,
        stocks: true
      },
    });

    return products.map(p => {
      const totalStock = p.stocks.reduce((sum, s) => sum + Number(s.qty), 0);
      return {
        ...p,
        stock: totalStock
      };
    });
  }

  findOne(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
  }

  update(id: string, updateProductDto: UpdateProductDto) {
    return this.prisma.product.update({
      where: { id },
      data: updateProductDto,
    });
  }

  remove(id: string) {
    return this.prisma.product.delete({ where: { id } });
  }

  async applyGlobalMarkup(percentage: number) {
    const products = await this.prisma.product.findMany();

    let updatedCount = 0;
    for (const product of products) {
      if (Number(product.cost) > 0) {
        const newPrice = Number(product.cost) * (1 + percentage / 100);
        await this.prisma.product.update({
          where: { id: product.id },
          data: { price: newPrice }
        });
        updatedCount++;
      }
    }
    return { success: true, count: updatedCount };
  }
}
