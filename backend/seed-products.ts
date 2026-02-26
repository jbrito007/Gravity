import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const generateRandomProducts = async (count: number) => {
    try {
        console.log(`Starting generation of ${count} products...`);

        // 1. Get or create a Warehouse
        let warehouse = await prisma.warehouse.findFirst();
        if (!warehouse) {
            console.log('No warehouse found. Creating default warehouse...');
            warehouse = await prisma.warehouse.create({
                data: {
                    name: 'Principal Almacén',
                    address: 'Test Address'
                }
            });
        }

        // 2. Get or create Categories
        const categoryNames = ['Electrónica', 'Ropa', 'Hogar', 'Ferretería', 'Juguetes', 'Deportes', 'Alimentos'];
        const categories = [];

        for (const name of categoryNames) {
            let cat = await prisma.category.findUnique({ where: { name } });
            if (!cat) {
                cat = await prisma.category.create({ data: { name } });
            }
            categories.push(cat);
        }

        // 3. Get a user for createdBy
        const user = await prisma.user.findFirst();
        const createdBy = user ? user.id : undefined;

        console.log('Inserting products...');

        let insertedCount = 0;
        const batchSize = 50; // Insert in smaller batches to avoid transaction limits if any

        for (let i = 0; i < count; i++) {
            const randomCat = categories[Math.floor(Math.random() * categories.length)];
            const cost = parseFloat((Math.random() * 50 + 5).toFixed(2));
            const price = parseFloat((cost * (1 + Math.random() * 0.5 + 0.2)).toFixed(2)); // 20-70% markup
            const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase();

            // Generate a unique SKU
            const sku = `PROD-${i + 1000}-${randomSuffix}`;
            const name = `Producto Test ${randomCat.name} ${i + 1}`;

            // Need transaction to ensure both product and stock are created together securely if needed, 
            // but loop is fine here.
            await prisma.$transaction(async (tx) => {
                const product = await tx.product.create({
                    data: {
                        sku,
                        name,
                        categoryId: randomCat.id,
                        cost,
                        price,
                        taxRate: 18.00, // standard ITBIS
                        unit: 'UND',
                        createdBy,
                    }
                });

                // Add stock
                await tx.productStock.create({
                    data: {
                        productId: product.id,
                        warehouseId: warehouse.id,
                        qty: Math.floor(Math.random() * 200) + 10, // 10 to 210
                        minQty: 10
                    }
                });
            });

            insertedCount++;
            if (insertedCount % batchSize === 0) {
                console.log(`Progress: ${insertedCount}/${count} products inserted.`);
            }
        }

        console.log(`Successfully generated and inserted ${count} products with stock.`);

    } catch (error) {
        console.error('Error seeding products:', error);
    } finally {
        await prisma.$disconnect();
    }
};

// Run the script
generateRandomProducts(300);
