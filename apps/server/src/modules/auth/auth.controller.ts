import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiErrorDto } from '../../common/api-error.js';
import { DatabaseService } from '../../infrastructure/database.service.js';
import { AuthService } from './auth.service.js';
import {
  EmailDto,
  LoginDto,
  LoginResponseDto,
  MessageDto,
  ProfileDto,
  RegisterDto,
  ResetPasswordDto,
  SessionDto,
  UserDto,
} from './auth.dto.js';
import { RateLimitService } from './rate-limit.service.js';
import { CurrentUser, RequireSession, type AuthenticatedRequest } from './session.guard.js';

@ApiTags('Account')
@ApiBadRequestResponse({ type: ApiErrorDto })
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(RateLimitService) private readonly limits: RateLimitService,
    @Inject(DatabaseService) private readonly db: DatabaseService,
  ) {}
  private async protect(request: Request, kind: string, email = '') {
    if (!request.is('application/json')) throw new ForbiddenException('Ожидается JSON-запрос.');
    await this.limits.consume(`auth:${request.ip}`, 100, 900);
    await this.limits.consume(`${kind}:${request.ip}:${email}`, kind === 'login' ? 10 : 5, 900);
  }
  @Post('register')
  @HttpCode(200)
  @ApiOkResponse({ type: MessageDto })
  async register(@Body() input: RegisterDto, @Req() request: Request): Promise<MessageDto> {
    await this.protect(request, 'register', input.email);
    await this.auth.register(input);
    return { message: 'Аккаунт создан. Можно войти.' };
  }
  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorDto })
  async login(@Body() input: LoginDto, @Req() request: Request): Promise<LoginResponseDto> {
    await this.protect(request, 'login', input.email);
    const { user, token } = await this.auth.login(input);
    return { user, token };
  }
  @Get('session')
  @RequireSession()
  @ApiOkResponse({ type: SessionDto })
  session(@Req() request: AuthenticatedRequest): SessionDto {
    return { user: request.auth.user };
  }
  @Post('logout')
  @HttpCode(200)
  @RequireSession()
  @ApiOkResponse({ type: MessageDto })
  async logout(@Req() request: AuthenticatedRequest): Promise<MessageDto> {
    await this.db.session.deleteMany({ where: { id: request.auth.sessionId } });
    return { message: 'Вы вышли из аккаунта.' };
  }
  @Post('forgot-password')
  @HttpCode(200)
  @ApiOkResponse({ type: MessageDto })
  async forgot(@Body() input: EmailDto, @Req() request: Request): Promise<MessageDto> {
    await this.protect(request, 'forgot', input.email);
    await this.auth.requestEmail(input.email, 'RESET_PASSWORD');
    return { message: 'Если аккаунт существует, письмо для восстановления будет отправлено.' };
  }
  @Post('reset-password')
  @HttpCode(200)
  @ApiOkResponse({ type: MessageDto })
  async reset(@Body() input: ResetPasswordDto, @Req() request: Request): Promise<MessageDto> {
    await this.protect(request, 'reset');
    await this.auth.consumeToken(input.token, 'RESET_PASSWORD', input.password);
    return { message: 'Пароль изменён. Войдите с новым паролем.' };
  }
}
@ApiTags('Profile')
@RequireSession()
@Controller('users')
export class UsersController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}
  @Patch('me')
  @ApiOkResponse({ type: UserDto })
  update(@CurrentUser() user: UserDto, @Body() input: ProfileDto): Promise<UserDto> {
    return this.auth.updateProfile(user.id, input);
  }
}
