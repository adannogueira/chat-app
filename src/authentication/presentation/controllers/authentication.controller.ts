import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ZodResponse } from 'nestjs-zod';
import { AuthenticationService } from '@/authentication/application/authentication.service';
import { RegisterInputDto, RegisterOutputDto } from '../dto/register-user.dto';
import { LoginInputDto, LoginOutputDto } from '../dto/login-user.dto';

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
  async login(@Body() { password, username }: LoginInputDto) {
    return await this.authenticationService.authenticateUser(username, password)
  }

  @Post('logout')
  async logout() {}
}
