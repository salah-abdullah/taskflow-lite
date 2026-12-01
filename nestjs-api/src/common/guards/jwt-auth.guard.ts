import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { getJwtSecret } from '../../config/security.config';
import { UserRole } from '../../users/entities/user.entity';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: unknown }>();
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('A Bearer authentication token is required');
    }
    const token = authHeader.slice(7);
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: getJwtSecret(),
        algorithms: ['HS256'],
      });
      const id = Number(payload.sub);
      if (!Number.isSafeInteger(id) || !Object.values(UserRole).includes(payload.role)) {
        throw new Error('Malformed claims');
      }
      request.user = { id, email: payload.email, role: payload.role };
      return true;
    } catch {
      throw new UnauthorizedException('The token is invalid or expired');
    }
  }
}
