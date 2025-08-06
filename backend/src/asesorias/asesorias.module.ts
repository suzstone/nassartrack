import { Module } from '@nestjs/common';
import { AsesoriasController } from './asesorias.controller';
import { AsesoriasService } from './asesorias.service';
import { ActividadesModule } from '../actividades/actividades.module';

@Module({
  imports: [ActividadesModule],
  controllers: [AsesoriasController],
  providers: [AsesoriasService],
  exports: [AsesoriasService]
})
export class AsesoriasModule {} 