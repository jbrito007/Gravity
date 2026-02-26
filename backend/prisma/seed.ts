import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcrypt' // we need to install bcrypt or use a placeholder hashing for now, or just use 'admin' as hash and let AuthService handle it later? 
// The prompt requires real security. I should probably use bcryptjs or similar if available, or just standard bcrypt.
// I'll check if bcrypt is installed. If not, I'll install it.
// For now, I'll use a placeholder hash that matches "admin123" to be replaced or handled by Auth service.
// Actually, standard practice is to use a library. I'll stick to a simple function or placeholder if lib missing.
// But better to do it right. I'll add bcrypt installation to the plan.

const prisma = new PrismaClient()

const PERMISSIONS = [
    // Products
    { code: 'products.read', description: 'Ver productos', module: 'Productos' },
    { code: 'products.create', description: 'Crear productos', module: 'Productos' },
    { code: 'products.update', description: 'Actualizar productos', module: 'Productos' },
    { code: 'products.delete', description: 'Eliminar productos', module: 'Productos' },

    // Warehouses
    { code: 'warehouses.read', description: 'Ver almacenes', module: 'Almacenes' },
    { code: 'warehouses.create', description: 'Crear almacenes', module: 'Almacenes' },
    { code: 'warehouses.update', description: 'Actualizar almacenes', module: 'Almacenes' },
    { code: 'warehouses.delete', description: 'Eliminar almacenes', module: 'Almacenes' },

    // Inventory
    { code: 'inventory.read', description: 'Ver inventario', module: 'Inventario' },
    { code: 'inventory.adjust', description: 'Ajustar inventario', module: 'Inventario' },
    { code: 'inventory.transfer', description: 'Transferir inventario', module: 'Inventario' },
    { code: 'inventory.manage', description: 'Gestionar configuración de inventario', module: 'Inventario' },

    // Purchases
    { code: 'purchases.read', description: 'Ver compras', module: 'Compras' },
    { code: 'purchases.create', description: 'Crear compras', module: 'Compras' },
    { code: 'purchases.confirm', description: 'Confirmar compras', module: 'Compras' },
    { code: 'purchases.cancel', description: 'Anular compras', module: 'Compras' },

    // Sales
    { code: 'sales.read', description: 'Ver ventas', module: 'Ventas' },
    { code: 'sales.create', description: 'Crear ventas', module: 'Ventas' },
    { code: 'sales.void', description: 'Anular ventas', module: 'Ventas' },
    { code: 'sales.print', description: 'Imprimir ventas', module: 'Ventas' },

    // Cash
    { code: 'cash.open', description: 'Abrir caja', module: 'Caja' },
    { code: 'cash.read', description: 'Ver sesiones de caja', module: 'Caja' },
    { code: 'cash.close', description: 'Cerrar caja', module: 'Caja' },
    { code: 'cash.move', description: 'Registrar movimientos de caja', module: 'Caja' },

    // Users/Roles
    { code: 'users.read', description: 'Ver usuarios', module: 'Usuarios' },
    { code: 'users.create', description: 'Crear usuarios', module: 'Usuarios' },
    { code: 'users.update', description: 'Actualizar usuarios', module: 'Usuarios' },
    { code: 'users.delete', description: 'Eliminar usuarios', module: 'Usuarios' },

    { code: 'roles.read', description: 'Ver roles', module: 'Roles' },
    { code: 'roles.create', description: 'Crear roles', module: 'Roles' },
    { code: 'roles.update', description: 'Actualizar roles', module: 'Roles' },
    { code: 'roles.delete', description: 'Eliminar roles', module: 'Roles' },
    { code: 'permissions.read', description: 'Ver permisos', module: 'Roles' },

    // Reports
    { code: 'reports.read', description: 'Ver reportes', module: 'Reportes' },

    // Settings
    { code: 'settings.manage', description: 'Gestionar configuración', module: 'Configuración' },

    // Suppliers (New)
    { code: 'suppliers.read', description: 'Ver proveedores', module: 'Proveedores' },
    { code: 'suppliers.create', description: 'Crear proveedores', module: 'Proveedores' },
    { code: 'suppliers.update', description: 'Actualizar proveedores', module: 'Proveedores' },
    { code: 'suppliers.delete', description: 'Eliminar proveedores', module: 'Proveedores' },

    // Customers (New)
    { code: 'customers.read', description: 'Ver clientes', module: 'Clientes' },
    { code: 'customers.create', description: 'Crear clientes', module: 'Clientes' },
    { code: 'customers.update', description: 'Actualizar clientes', module: 'Clientes' },
    { code: 'customers.delete', description: 'Eliminar clientes', module: 'Clientes' },
]

const ROLES = {
    ADMIN: 'Admin',
    SUPERVISOR: 'Supervisor',
    CASHIER: 'Cajero',
    WAREHOUSE: 'Almacén',
}

async function main() {
    console.log('Seeding database...')

    // Upsert Permissions
    const permissionsMap = new Map()
    for (const p of PERMISSIONS) {
        const perm = await prisma.permission.upsert({
            where: { code: p.code },
            update: { description: p.description, module: p.module },
            create: p,
        })
        permissionsMap.set(p.code, perm.id)
    }

    // Create Roles
    const adminRole = await prisma.role.upsert({
        where: { name: ROLES.ADMIN },
        update: {},
        create: { name: ROLES.ADMIN, description: 'Administrator with full access' },
    })

    const supervisorRole = await prisma.role.upsert({
        where: { name: ROLES.SUPERVISOR },
        update: {},
        create: { name: ROLES.SUPERVISOR, description: 'Supervisor access' },
    })

    const cashierRole = await prisma.role.upsert({
        where: { name: ROLES.CASHIER },
        update: {},
        create: { name: ROLES.CASHIER, description: 'Cashier access' },
    })

    const warehouseRole = await prisma.role.upsert({
        where: { name: ROLES.WAREHOUSE },
        update: {},
        create: { name: ROLES.WAREHOUSE, description: 'Warehouse access' },
    })

    // Assign Permissions to Roles (Simplified logic)
    // Admin gets everything
    const allPermIds = Array.from(permissionsMap.values())

    // Clean existing role permissions for Admin to re-assign (optional, upsert logic for relation is harder)
    // For seeding, we usually just loop and modify if needed.
    // Using createMany or map.

    // Helper to assign perms
    const assign = async (roleId: string, permCodes: string[]) => {
        for (const code of permCodes) {
            const permId = permissionsMap.get(code)
            if (permId) {
                await prisma.rolePermission.upsert({
                    where: {
                        roleId_permissionId: { roleId, permissionId: permId }
                    },
                    create: { roleId, permissionId: permId },
                    update: {}
                })
            }
        }
    }

    // Admin
    const allCodes = PERMISSIONS.map(p => p.code)
    await assign(adminRole.id, allCodes)

    // Supervisor (Sales, Purchase, Reports, Cash, Products, Inventory)
    await assign(supervisorRole.id, allCodes.filter(c =>
        c.startsWith('sales') || c.startsWith('purchases') || c.startsWith('reports') || c.startsWith('cash') || c.startsWith('inventory') || c.startsWith('products')
    ))

    // Cashier (Sales, Cash, Products Read)
    await assign(cashierRole.id, allCodes.filter(c =>
        c.startsWith('sales') || c.startsWith('cash') || c.startsWith('products.read')
    ))

    // Warehouse (Inventory, Transfers)
    await assign(warehouseRole.id, allCodes.filter(c =>
        c.startsWith('inventory') || c.startsWith('warehouses') || c.startsWith('products.read')
    ))

    // Create Default Warehouse
    const warehouse = await prisma.warehouse.upsert({
        where: { name: 'Main Warehouse' },
        update: {},
        create: {
            name: 'Main Warehouse',
            address: '123 Tech Street',
        }
    })
    console.log({ warehouse })

    // Create Admin User
    const passwordHash = await bcrypt.hash('admin123', 10)

    const adminUser = await prisma.user.upsert({
        where: { username: 'admin' },
        update: {},
        create: {
            username: 'admin',
            fullName: 'System Administrator',
            email: 'admin@pos.com',
            passwordHash,
            // Assign Admin Role
            roles: {
                create: { roleId: adminRole.id }
            },
        }
    })

    console.log({ adminUser })

    console.log('Seeding completed.')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
