import { Controller, Post, Get, Delete, Patch, Body, Param, UseGuards, Request, Put, Query } from '@nestjs/common';
import { ActividadesService, CrearActividadDto } from './actividades.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DataSource } from 'typeorm';

@Controller('actividades')
export class ActividadesController {
  constructor(
    private readonly actividadesService: ActividadesService,
    private dataSource: DataSource
  ) {}

  @Get('test')
  async test() {
    return { message: 'Actividades module is working!' };
  }

  @Get('ping')
  async ping() {
    return { message: 'Actividades module is loaded and responding!' };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async crearActividad(@Body() dto: CrearActividadDto, @Request() req) {
    // Asignar el usuario autenticado como creador
    dto.creado_por = req.user.id;
    
    return await this.actividadesService.crearActividad(dto);
  }

  @Get('expediente/:idExpediente')
  @UseGuards(JwtAuthGuard)
  async obtenerActividadesPorExpediente(@Param('idExpediente') idExpediente: string) {
    return await this.actividadesService.obtenerActividadesPorExpediente(parseInt(idExpediente));
  }

  @Delete('archivo/:id')
  @UseGuards(JwtAuthGuard)
  async eliminarArchivo(
    @Param('id') id: string,
    @Body() body: { id_actividad: number }
  ) {
    const archivoId = parseInt(id);
    return await this.actividadesService.eliminarArchivo(archivoId, body.id_actividad);
  }

  @Delete('asesoria/:id')
  @UseGuards(JwtAuthGuard)
  async eliminarAsesoria(
    @Param('id') id: string,
    @Body() body: { id_actividad: number }
  ) {
    const asesoriaId = parseInt(id);
    return await this.actividadesService.eliminarAsesoria(asesoriaId, body.id_actividad);
  }

  @Patch('asesoria/:id/cancelar')
  @UseGuards(JwtAuthGuard)
  async cancelarAsesoria(
    @Param('id') id: string,
    @Body() body: { id_actividad: number }
  ) {
    const asesoriaId = parseInt(id);
    return await this.actividadesService.cancelarAsesoria(asesoriaId, body.id_actividad);
  }

  @Patch('asesoria/:id/ejecutar')
  @UseGuards(JwtAuthGuard)
  async ejecutarAsesoria(
    @Param('id') id: string,
    @Body() body: { id_actividad: number }
  ) {
    const asesoriaId = parseInt(id);
    return await this.actividadesService.ejecutarAsesoria(asesoriaId, body.id_actividad);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async eliminarActividad(@Param('id') id: string) {
    const actividadId = parseInt(id);
    return await this.actividadesService.eliminarActividad(actividadId);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  async actualizarActividad(@Param('id') id: string, @Body() dto: any) {
    dto.id_actividad = parseInt(id);
    return await this.actividadesService.actualizarActividad(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('proximas-asesorias')
  async getProximasAsesorias(@Request() req, @Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit) : 4;
    console.log('getProximasAsesorias called with:', { userId: req.user.id, rolId: req.user.rol_id, limit: limitNum });
    const result = await this.actividadesService.getProximasAsesorias(req.user.id, req.user.rol_id, limitNum);
    console.log('getProximasAsesorias result:', result);
    return result;
  }

  @Get('test-asesorias')
  async testAsesorias() {
    // Test endpoint to check if there are any asesorías in the database
    const query = 'SELECT * FROM asesorias';
    const result = await this.dataSource.query(query);
    console.log('All asesorías in database:', result);
    return result;
  }

  @Get('test-asesorias-usuario/:userId')
  async testAsesoriasUsuario(@Param('userId') userId: string) {
    // Test endpoint to check asesorías for a specific user
    const query = `
      SELECT 
        a.*,
        u.nombres as abogado_nombres,
        u.apellidos as abogado_apellidos
      FROM asesorias a
      LEFT JOIN usuarios u ON a.id_abogado = u.id
      WHERE a.id_abogado = $1
    `;
    const result = await this.dataSource.query(query, [parseInt(userId)]);
    console.log(`Asesorías para usuario ${userId}:`, result);
    return result;
  }

  @Get('test-asesorias-simple')
  async testAsesoriasSimple() {
    // Test endpoint para verificar datos básicos
    console.log('=== TEST ASESORIAS SIMPLE ===');
    
    // 1. Verificar todas las asesorías
    const allAsesorias = await this.dataSource.query('SELECT * FROM asesorias');
    console.log('1. Todas las asesorías:', allAsesorias);
    
    // 2. Verificar asesorías futuras
    const asesoriasFuturas = await this.dataSource.query('SELECT * FROM asesorias WHERE fecha >= NOW()');
    console.log('2. Asesorías futuras:', asesoriasFuturas);
    
    // 3. Verificar usuarios
    const usuarios = await this.dataSource.query('SELECT id, nombres, apellidos, rol_id FROM usuarios');
    console.log('3. Usuarios:', usuarios);
    
    // 4. Verificar clientes
    const clientes = await this.dataSource.query('SELECT * FROM clientes');
    console.log('4. Clientes:', clientes);
    
    // 5. Verificar expedientes
    const expedientes = await this.dataSource.query('SELECT * FROM expedientes');
    console.log('5. Expedientes:', expedientes);
    
    return {
      allAsesorias,
      asesoriasFuturas,
      usuarios,
      clientes,
      expedientes
    };
  }
} 