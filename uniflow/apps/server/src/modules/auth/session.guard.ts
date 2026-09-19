import {
  applyDecorators,
  createParamDecorator,
  Inject,
  Injectable,
  UnauthorizedException,
  UseGuards,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { Request } from 'express';
import { DatabaseService } from '../../infrastructure/database.service.js';
import type { UserDto } from './auth.dto.js';
import { presentUser, userSelection } from './auth.service.js';
import { hashToken } from './tokens.js';

export type AuthenticatedRequest = Request & {
  auth: { user: UserDto; sessionId: string };
};
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/i)?.[1];
    if (!token) throw new UnauthorizedException('Войдите в аккаунт.');
    const session = await this.db.session.findUnique({
      where: { tokenHash: hashToken(token) },
      select: { id: true, expiresAt: true, user: { select: userSelection } },
    });
    if (!session || session.expiresAt <= new Date())
      throw new UnauthorizedException('Сессия истекла. Войдите снова.');
    request.auth = { user: presentUser(session.user), sessionId: session.id };
    return true;
  }
}
export const RequireSession = () => applyDecorators(UseGuards(SessionGuard), ApiBearerAuth());
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().auth.user,
);
