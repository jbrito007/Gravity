import { Controller, Get, Patch, Post, Body, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Controller('settings')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class SettingsController {
    constructor(private readonly settingsService: SettingsService) { }

    @Get()
    // Allow all authenticated users to read settings (for receipts/reports)
    getSettings() {
        return this.settingsService.getSettings();
    }

    @Patch()
    @Permissions('settings.manage')
    updateSettings(@Body() data: UpdateSettingsDto) {
        return this.settingsService.updateSettings(data);
    }

    @Post('logo')
    @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
    @Permissions('settings.manage')
    @UseInterceptors(FileInterceptor('file', {
        storage: diskStorage({
            destination: './uploads',
            filename: (req: any, file: any, cb: any) => {
                const randomName = Array(32).fill(null).map(() => (Math.round(Math.random() * 16)).toString(16)).join('');
                return cb(null, `${randomName}${extname(file.originalname)}`);
            },
        }),
    }))
    async uploadLogo(@UploadedFile() file: any) { // Using any to bypass strict type check for now
        const logoUrl = `/uploads/${file.filename}`;
        await this.settingsService.updateSettings({ logoUrl });
        return { logoUrl };
    }
}
