import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Request, Patch } from '@nestjs/common';
import { AsesoriasService, CreateAsesoriaDto, UpdateAsesoriaDto } from './asesorias.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('asesorias')
@UseGuards(JwtAuthGuard)
export class AsesoriasController {
  constructor(private readonly asesoriasService: AsesoriasService) {}

  @Post()
  async createAsesoria(@Body() createAsesoriaDto: CreateAsesoriaDto, @Request() req) {
    return await this.asesoriasService.createAsesoria(createAsesoriaDto);
  }

  @Get()
  async getAsesorias(
    @Query('search') search?: string,
    @Query('estado') estado?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Request() req?: any
  ) {
    const userId = req.user.id;
    const userRole = req.user.rol_id;
    const pageNum = page ? parseInt(page) : 1;
    const limitNum = limit ? parseInt(limit) : 10;

    return await this.asesoriasService.getAsesorias(
      userId,
      userRole,
      search,
      estado,
      pageNum,
      limitNum
    );
  }

  @Get('proximas')
  async getProximasAsesorias(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit) : 4;
    return await this.asesoriasService.getProximasAsesorias(limitNum);
  }

  @Get(':id')
  async getAsesoriaById(@Param('id') id: string, @Request() req) {
    const userId = req.user.id;
    const userRole = req.user.rol_id;
    return await this.asesoriasService.getAsesoriaById(parseInt(id), userId, userRole);
  }

  @Get('catalogos/estados')
  async getEstadosAsesoria() {
    return await this.asesoriasService.getEstadosAsesoria();
  }

  @Get('catalogos/tipos')
  async getTiposAsesoria() {
    return await this.asesoriasService.getTiposAsesoria();
  }

  @Get('catalogos/clientes')
  async getClientes() {
    return await this.asesoriasService.getClientes();
  }

  @Get('catalogos/abogados')
  async getAbogados() {
    return await this.asesoriasService.getAbogados();
  }

  @Get('catalogos/expedientes/:clienteId')
  async getExpedientesPorCliente(@Param('clienteId') clienteId: string) {
    return await this.asesoriasService.getExpedientesPorCliente(parseInt(clienteId));
  }

  @Put(':id')
  async updateAsesoria(
    @Param('id') id: string,
    @Body() updateAsesoriaDto: UpdateAsesoriaDto,
    @Request() req
  ) {
    const userId = req.user.id;
    const userRole = req.user.rol_id;
    return await this.asesoriasService.updateAsesoria(parseInt(id), updateAsesoriaDto, userId, userRole);
  }

  @Delete(':id')
  async deleteAsesoria(@Param('id') id: string, @Request() req) {
    const userId = req.user.id;
    const userRole = req.user.rol_id;
    return await this.asesoriasService.deleteAsesoria(parseInt(id), userId, userRole);
  }

  @Delete('multiple')
  async deleteAsesoriasMultiple(@Body() body: { ids: number[] }, @Request() req) {
    const userId = req.user.id;
    const userRole = req.user.rol_id;
    return await this.asesoriasService.deleteAsesoriasMultiple(body.ids, userId, userRole);
  }

  @Patch(':id/cancelar')
  async cancelarAsesoria(@Param('id') id: string, @Request() req) {
    const userId = req.user.id;
    const userRole = req.user.rol_id;
    return await this.asesoriasService.cancelarAsesoria(parseInt(id), userId, userRole);
  }

  @Patch(':id/ejecutar')
  async ejecutarAsesoria(@Param('id') id: string, @Request() req) {
    const userId = req.user.id;
    const userRole = req.user.rol_id;
    return await this.asesoriasService.ejecutarAsesoria(parseInt(id), userId, userRole);
  }
} 