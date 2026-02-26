import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Fixing permissions...');

    const productsRead = await prisma.permission.findUnique({ where: { code: 'products.read' } });
    if (!productsRead) {
        console.error('Permission products.read not found');
        return;
    }

    // Fix Cashier
    const cashier = await prisma.role.findUnique({ where: { name: 'Cajero' } });
    if (cashier) {
        await prisma.rolePermission.upsert({
            where: { roleId_permissionId: { roleId: cashier.id, permissionId: productsRead.id } },
            create: { roleId: cashier.id, permissionId: productsRead.id },
            update: {}
        });
        console.log('Added products.read to Cashier');
    }

    // Fix Supervisor (Give all product perms)
    const supervisor = await prisma.role.findUnique({ where: { name: 'Supervisor' } });
    if (supervisor) {
        const productPerms = await prisma.permission.findMany({ where: { code: { startsWith: 'products' } } });
        for (const p of productPerms) {
            await prisma.rolePermission.upsert({
                where: { roleId_permissionId: { roleId: supervisor.id, permissionId: p.id } },
                create: { roleId: supervisor.id, permissionId: p.id },
                update: {}
            });
        }
        console.log('Added product permissions to Supervisor');
    }
}

main()
    .catch((e) => console.error(e))
    .finally(async () => await prisma.$disconnect());
