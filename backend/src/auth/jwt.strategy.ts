import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';

// TODO: Move to environment variable
export const jwtConstants = {
    secret: 'secretKey',
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(private usersService: UsersService) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: jwtConstants.secret,
        });
    }

    async validate(payload: any) {
        const user = await this.usersService.findOneWithRoles(payload.sub);
        if (!user) {
            throw new UnauthorizedException();
        }

        const permissions = user.roles.flatMap(ur =>
            ur.role.permissions.map(rp => rp.permission.code)
        );

        const roles = user.roles.map(ur => ur.role.name);

        return {
            userId: user.id,
            username: user.username,
            permissions: [...new Set(permissions)], // Unique permissions
            roles,
        };
    }
}
