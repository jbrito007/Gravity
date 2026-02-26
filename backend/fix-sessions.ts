import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixCashSessions() {
    console.log('Fetching closed sessions...');
    const closedSessions = await prisma.cashSession.findMany({
        where: { status: 'CLOSED' },
        include: { movements: true }
    });

    console.log(`Found ${closedSessions.length} closed sessions. Fixing...`);

    for (const session of closedSessions) {
        const totalIn = session.movements
            .filter(m => m.type === 'IN')
            .reduce((sum, m) => sum + Number(m.amount), 0);

        const totalOut = session.movements
            .filter(m => m.type === 'OUT')
            .reduce((sum, m) => sum + Number(m.amount), 0);

        const salesWithCash = await prisma.sale.findMany({
            where: { cashSessionId: session.id },
            include: { payments: { where: { method: 'CASH' } } }
        });

        const totalCashSales = salesWithCash.reduce((sum, sale) => {
            const cashPaymentsTotal = sale.payments.reduce((pSum, p) => pSum + Number(p.amount), 0);
            return sum + cashPaymentsTotal;
        }, 0);

        const expectedBalance = Number(session.openingAmount) + totalCashSales + totalIn - totalOut;
        const difference = Number(session.closingAmountCounted) - expectedBalance;

        await prisma.cashSession.update({
            where: { id: session.id },
            data: {
                expectedCash: expectedBalance,
                difference: difference
            }
        });
        console.log(`Updated Session ${session.id}: Difference ${difference}`);
    }

    console.log('Fix completed.');
}

fixCashSessions()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
