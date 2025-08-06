import { Controller, Get, Query, Delete, Param, HttpException, HttpStatus, Post, Body } from '@nestjs/common';
import { UsersService, UsersResponse } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getUsers(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('search') search: string = '',
    @Query('role') role: string = '',
    @Query('status') status: string = ''
  ): Promise<UsersResponse> {
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    
    return this.usersService.getUsers({
      page: pageNum,
      limit: limitNum,
      search,
      role,
      status
    });
  }

  @Get('stats')
  async getUserStats() {
    return this.usersService.getUserStats();
  }

  @Get(':id')
  async getUserDetails(@Param('id') id: string) {
    const userId = parseInt(id, 10);
    if (isNaN(userId)) {
      throw new HttpException('ID de usuario inválido', HttpStatus.BAD_REQUEST);
    }
    
    const userDetails = await this.usersService.getUserDetails(userId);
    if (!userDetails) {
      throw new HttpException('Usuario no encontrado', HttpStatus.NOT_FOUND);
    }
    
    return userDetails;
  }

  @Delete(':id')
  async deleteUser(@Param('id') id: string) {
    const userId = parseInt(id, 10);
    if (isNaN(userId)) {
      throw new HttpException('ID de usuario inválido', HttpStatus.BAD_REQUEST);
    }
    
    const result = await this.usersService.deleteUser(userId);
    if (!result.success) {
      throw new HttpException(result.message, HttpStatus.BAD_REQUEST);
    }
    
    return { message: 'Usuario eliminado exitosamente' };
  }

  @Post('delete-multiple')
  async deleteMultipleUsers(@Body() body: { userIds: number[] }) {
    if (!body.userIds || !Array.isArray(body.userIds) || body.userIds.length === 0) {
      throw new HttpException('Lista de IDs de usuarios inválida', HttpStatus.BAD_REQUEST);
    }
    
    const results = await this.usersService.deleteMultipleUsers(body.userIds);
    const successCount = results.filter(r => r.success).length;
    const errorCount = results.length - successCount;
    
    return { 
      message: `${successCount} usuario(s) eliminado(s) exitosamente${errorCount > 0 ? `, ${errorCount} error(es)` : ''}`,
      results 
    };
  }
} 