import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request, Query } from '@nestjs/common';
import { ExpedientesService, CreateExpedienteDto, UpdateExpedienteDto } from './expedientes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('expedientes')
export class ExpedientesController {
  constructor(private readonly expedientesService: ExpedientesService) {}

  @Get('test')
  test() {
    console.log('Test endpoint called');
    return { message: 'Expedientes controller is working', timestamp: new Date().toISOString() };
  }

  @Get('catalogos/estados')
  async getEstadosExpediente() {
    console.log('Getting estados expediente');
    try {
      const result = await this.expedientesService.getEstadosExpediente();
      console.log('Estados result:', result);
      return result;
    } catch (error) {
      console.error('Error getting estados:', error);
      throw error;
    }
  }

  @Get('catalogos/tipos-asesoria')
  async getTiposAsesoria() {
    console.log('Getting tipos asesoria');
    try {
      const result = await this.expedientesService.getTiposAsesoria();
      console.log('Tipos result:', result);
      return result;
    } catch (error) {
      console.error('Error getting tipos:', error);
      throw error;
    }
  }

  @Get('catalogos/estados-asesoria')
  async getEstadosAsesoria() {
    console.log('Getting estados asesoria');
    try {
      const result = await this.expedientesService.getEstadosAsesoria();
      console.log('Estados asesoria result:', result);
      return result;
    } catch (error) {
      console.error('Error getting estados asesoria:', error);
      throw error;
    }
  }

  @Get('catalogos/clientes')
  async getClientes() {
    console.log('Getting clientes');
    try {
      const result = await this.expedientesService.getClientes();
      console.log('Clientes result:', result);
      return result;
    } catch (error) {
      console.error('Error getting clientes:', error);
      throw error;
    }
  }

  @Get('catalogos/abogados')
  async getAbogados() {
    console.log('Getting abogados');
    try {
      const result = await this.expedientesService.getAbogados();
      console.log('Abogados result:', result);
      return result;
    } catch (error) {
      console.error('Error getting abogados:', error);
      throw error;
    }
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  async createExpediente(@Body() createExpedienteDto: CreateExpedienteDto, @Request() req) {
    createExpedienteDto.creado_por = req.user.id;
    return await this.expedientesService.createExpediente(createExpedienteDto);
  }

  @UseGuards(JwtAuthGuard)
  @Put(':id')
  async updateExpediente(
    @Param('id') id: string, 
    @Body() updateExpedienteDto: UpdateExpedienteDto, 
    @Request() req
  ) {
    return await this.expedientesService.updateExpediente(
      parseInt(id), 
      updateExpedienteDto, 
      req.user.id, 
      req.user.rol_id
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('recientes')
  async getExpedientesRecientes(@Request() req, @Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit) : 4;
    return await this.expedientesService.getExpedientesRecientes(req.user.id, req.user.rol_id, limitNum);
  }

  @UseGuards(JwtAuthGuard)
  @Get('activos-usuario')
  async getExpedientesActivosUsuario(@Request() req) {
    return await this.expedientesService.getExpedientesActivosUsuario(req.user.id, req.user.rol_id);
  }

  @UseGuards(JwtAuthGuard)
  @Get('cliente/:clienteId')
  async getExpedientesPorCliente(@Param('clienteId') clienteId: string, @Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit) : 3;
    return await this.expedientesService.getExpedientesPorCliente(parseInt(clienteId), limitNum);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getExpedientes(
    @Request() req, 
    @Query('search') search?: string, 
    @Query('estado') estado?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string
  ) {
    try {
      const pageNum = page ? parseInt(page) : 1;
      const limitNum = limit ? parseInt(limit) : 10;
      return await this.expedientesService.getExpedientes(req.user.id, req.user.rol_id, search, estado, pageNum, limitNum);
    } catch (error) {
      console.error('Error en getExpedientes controller:', error);
      return {
        expedientes: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0
      };
    }
  }

  @UseGuards(JwtAuthGuard)
  @Delete('multiple/delete')
  async deleteExpedientesMultiple(@Body() body: { ids: number[] }, @Request() req) {
    return await this.expedientesService.deleteExpedientesMultiple(body.ids, req.user.id, req.user.rol_id);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getExpedienteById(@Param('id') id: string, @Request() req) {
    return await this.expedientesService.getExpedienteById(+id, req.user.id, req.user.rol_id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  async deleteExpediente(@Param('id') id: string, @Request() req) {
    return await this.expedientesService.deleteExpediente(+id, req.user.id, req.user.rol_id);
  }
} 