import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class RolesService {
    constructor(private prisma: PrismaService) { }

    async create(createRoleDto: CreateRoleDto) {
        const { permissionCodes, ...roleData } = createRoleDto;

        const existingRole = await this.prisma.role.findUnique({
            where: { name: roleData.name },
        });
        if (existingRole) {
            throw new ConflictException('Role already exists');
        }

        let permissionsConnect: Prisma.RolePermissionCreateNestedManyWithoutRoleInput | undefined;

        if (permissionCodes && permissionCodes.length > 0) {
            const perms = await this.prisma.permission.findMany({
                where: { code: { in: permissionCodes } }
            });

            permissionsConnect = {
                create: perms.map((p) => ({
                    permission: { connect: { id: p.id } },
                })),
            };
        }

        return this.prisma.role.create({
            data: {
                ...roleData,
                permissions: permissionsConnect,
            },
            include: {
                permissions: {
                    include: { permission: true },
                },
            },
        });
    }

    findAll() {
        return this.prisma.role.findMany({
            include: {
                permissions: {
                    include: {
                        permission: true,
                    },
                },
                _count: {
                    select: { users: true },
                }
            },
        });
    }

    findAllPermissions() {
        return this.prisma.permission.findMany({
            orderBy: { module: 'asc' }
        });
    }

    findOne(id: string) {
        return this.prisma.role.findUnique({
            where: { id },
            include: {
                permissions: { include: { permission: true } }
            }
        });
    }

    async update(id: string, updateRoleDto: UpdateRoleDto) {
        const { permissionCodes, ...roleData } = updateRoleDto;

        await this.prisma.role.update({
            where: { id },
            data: roleData,
        });

        if (permissionCodes) {
            const perms = await this.prisma.permission.findMany({
                where: { code: { in: permissionCodes } }
            });
            const permIds = perms.map(p => p.id);

            await this.prisma.rolePermission.deleteMany({
                where: { roleId: id }
            });

            if (permIds.length > 0) {
                // Prisma createMany is not supported in nested update for M:N easily with extra fields,
                // but RolePermission has composite ID.
                // We use loop or raw query if createMany fails, but createMany is supported for simple models.
                // RolePermission has no other fields.
                await this.prisma.rolePermission.createMany({
                    data: permIds.map(pid => ({
                        roleId: id,
                        permissionId: pid
                    }))
                });
            }
        }

        return this.findOne(id);
    }

    remove(id: string) {
        return this.prisma.role.delete({ where: { id } });
    }
}
