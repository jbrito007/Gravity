import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding dummy business data...');

    // 1. Get Warehouse and Cashier
    const warehouse = await prisma.warehouse.findFirst();
    const adminUser = await prisma.user.findFirst({ where: { username: 'admin' } });

    if (!warehouse || !adminUser) {
        console.error('Warehouse or Admin not found. Run basic seed first.');
        return;
    }

    // 2. Create Categories
    const electronics = await prisma.category.upsert({
        where: { name: 'Electrónica' },
        update: {},
        create: { name: 'Electrónica' }
    });
    const accessories = await prisma.category.upsert({
        where: { name: 'Accesorios' },
        update: {},
        create: { name: 'Accesorios' }
    });

    // 3. Create Products
    const productsData = [
        { name: 'Laptop Gamer X1', sku: 'LAP-001', price: 1500, cost: 1000, categoryId: electronics.id },
        { name: 'Smartphone Pro Max', sku: 'PHN-002', price: 1200, cost: 800, categoryId: electronics.id },
        { name: 'Audífonos Bluetooth', sku: 'AUD-003', price: 150, cost: 80, categoryId: accessories.id },
        { name: 'Mouse Inalámbrico', sku: 'MOU-004', price: 50, cost: 25, categoryId: accessories.id },
        { name: 'Teclado Mecánico', sku: 'KEY-005', price: 100, cost: 60, categoryId: electronics.id },
    ];

    const products = [];
    for (const p of productsData) {
        // Create Product
        const product = await prisma.product.upsert({
            where: { sku: p.sku },
            update: {},
            create: {
                name: p.name,
                sku: p.sku,
                price: p.price,
                cost: p.cost,
                categoryId: p.categoryId,
                barcode: p.sku
            }
        });
        products.push(product);

        // Create Stock (only if not exists)
        const existingStock = await prisma.productStock.findUnique({
            where: {
                productId_warehouseId: {
                    productId: product.id,
                    warehouseId: warehouse.id
                }
            }
        });

        if (!existingStock) {
            await prisma.productStock.create({
                data: {
                    productId: product.id,
                    warehouseId: warehouse.id,
                    qty: Math.floor(Math.random() * 50) + 10
                }
            });
        }
    }

    // 4. Create a Cash Session
    const cashSession = await prisma.cashSession.create({
        data: {
            userId: adminUser.id,
            warehouseId: warehouse.id,
            openedAt: new Date(),
            openingAmount: 1000,
            status: 'OPEN'
        }
    });

    // 5. Create Sales (Past 7 days)
    const today = new Date();
    for (let i = 0; i < 20; i++) { // 20 random sales
        const daysAgo = Math.floor(Math.random() * 7);
        const saleDate = new Date();
        saleDate.setDate(today.getDate() - daysAgo);

        const numItems = Math.floor(Math.random() * 3) + 1;
        let total = 0;
        const detailsData = [];

        // Prepare details
        for (let j = 0; j < numItems; j++) {
            const prod = products[Math.floor(Math.random() * products.length)];
            const qty = Math.floor(Math.random() * 2) + 1;
            const lineTotal = Number(prod.price) * qty;
            total += lineTotal;
            detailsData.push({
                productId: prod.id,
                qty: qty,
                unitPrice: Number(prod.price),
                lineTotal: lineTotal
            });
        }

        // Create Sale
        const sale = await prisma.sale.create({
            data: {
                invoiceNumber: `INV-${Date.now()}-${i}`,
                warehouseId: warehouse.id,
                cashSessionId: cashSession.id,
                subtotal: total,
                total: total,
                status: 'COMPLETED',
                paymentMethod: i % 3 === 0 ? 'CARD' : 'CASH',
                soldAt: saleDate,
                createdAt: saleDate,
                createdBy: adminUser.id
            }
        });

        // Create Details
        for (const d of detailsData) {
            await prisma.saleDetail.create({
                data: {
                    saleId: sale.id,
                    productId: d.productId,
                    qty: d.qty,
                    unitPrice: d.unitPrice,
                    lineTotal: d.lineTotal
                }
            });
        }

        // Create Payment
        await prisma.payment.create({
            data: {
                saleId: sale.id,
                amount: total,
                method: i % 3 === 0 ? 'CARD' : 'CASH',
                createdBy: adminUser.id
            }
        });
    }

    console.log('Dummy data seeded successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
