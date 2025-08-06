import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
} from '@nestjs/common';
import { AuthService, CreateUserRequest, UpdateUserRequest } from './auth.service';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

export class LoginDto {
  email: string;
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Get('test')
  test() {
    return { message: 'CORS funciona correctamente' };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(LocalAuthGuard)
  async login(@Request() req) {
    return this.authService.login(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Request() req) {
    const token = req.headers.authorization?.replace('Bearer ', '');
    return this.authService.logout(token);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Request() req) {
    return req.user;
  }

  @UseGuards(JwtAuthGuard)
  @Get('validate')
  async validateToken(@Request() req) {
    return {
      valid: true,
      user: req.user,
    };
  }

  @Post('create-user')
  @UseGuards(JwtAuthGuard)
  async createUser(@Body() createUserRequest: CreateUserRequest) {
    return this.authService.createUser(createUserRequest);
  }

  @Get('user/:id')
  @UseGuards(JwtAuthGuard)
  async getUserById(@Param('id') id: string) {
    return this.authService.getUserById(parseInt(id));
  }

  @Put('user/:id')
  @UseGuards(JwtAuthGuard)
  async updateUser(@Param('id') id: string, @Body() updateUserRequest: UpdateUserRequest) {
    return this.authService.updateUser(parseInt(id), updateUserRequest);
  }

  @Get('roles')
  @UseGuards(JwtAuthGuard)
  async getRoles() {
    return this.authService.getRoles();
  }

  @Get('roles-public')
  async getRolesPublic() {
    return this.authService.getRoles();
  }

  @Get('test-roles')
  async testRoles() {
    try {
      const roles = await this.authService.getRoles();
      return { success: true, roles };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
} 