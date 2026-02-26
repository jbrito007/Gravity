import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
    constructor(private prisma: PrismaService) { }

    async getSettings() {
        const settings = await this.prisma.organization.findFirst();
        if (!settings) {
            return this.prisma.organization.create({
                data: {
                    name: 'My Company',
                },
            });
        }
        return settings;
    }

    async updateSettings(data: any) {
        const settings = await this.getSettings();
        return this.prisma.organization.update({
            where: { id: settings.id },
            data,
        });
    }
}
