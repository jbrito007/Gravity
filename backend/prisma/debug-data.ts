import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Checking Sales Data...');

    const count = await prisma.sale.count();
    console.log(`Total Sales: ${count}`);

    const sales = await prisma.sale.findMany({
        select: { id: true, createdAt: true, total: true, status: true },
        orderBy: { createdAt: 'desc' },
        take: 10
    });

    console.log('Recent 10 Sales:');
    console.table(sales);

    // Check grouped data logic
    const start = new Date();
    start.setDate(start.getDate() - 30);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const grouped = await prisma.sale.groupBy({
        by: ['createdAt'],
        _sum: { total: true },
        where: {
            createdAt: { gte: start, lte: end },
            status: 'COMPLETED'
        },
        orderBy: { createdAt: 'asc' }
    });

    console.log('Grouped Data (Raw from Prisma):');
    console.log(JSON.stringify(grouped, null, 2));
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
