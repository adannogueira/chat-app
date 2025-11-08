import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ZodResponse } from 'nestjs-zod';
import { AuthenticationService } from '@/authentication/application/authentication.service';
import { RegisterInputDto, RegisterOutputDto } from '../dto/register-user.dto';
import { LoginInputDto, LoginOutputDto } from '../dto/login-user.dto';
import { ListUsersInputDto, ListUsersOutputDto } from '../dto/list-users.dto';
import { LocalAuthenticationGuard, UserAuthenticatedGuard } from '@/shared/guards/local-authentication.guard';
import { AuthUser } from '@/shared/decorators/auth-user.decorator';
import type { UserDTO } from '@/authentication/application/authentication.service';

@Controller('auth')
export class AuthenticationController {
  constructor(private readonly authenticationService: AuthenticationService) {}

  @Post('register')
  @ZodResponse({ type: RegisterOutputDto })
  async createUser(@Body() createUserDto: RegisterInputDto) {
    return await this.authenticationService.createUser(createUserDto);
  }

  @Post('login')
  @ZodResponse({ type: LoginOutputDto })
  @UseGuards(LocalAuthenticationGuard)
  async login(@Body() { password, username }: LoginInputDto) {
    return await this.authenticationService.authenticateUser(username, password)
  }

  @Get('users')
  @ZodResponse({ type: ListUsersOutputDto })
  @UseGuards(UserAuthenticatedGuard)
  async listUsers(
    @Query() query: ListUsersInputDto,
    @AuthUser() user: UserDTO,
  ) {
    return await this.authenticationService.listUsers({
      usernameQuery: query.username,
      currentUserId: user.id,
      page: query.page,
      limit: query.limit,
    });
  }
}
