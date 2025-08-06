import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ReportsModule } from './reports/reports.module';
import { ExpedientesModule } from './expedientes/expedientes.module';
import { ActividadesModule } from './actividades/actividades.module';
import { AsesoriasModule } from './asesorias/asesorias.module';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'admin',
      database: 'nassartrack',
      autoLoadEntities: true,
      synchronize: false,
      /*ssl: {
        rejectUnauthorized: false
      },
      extra: {
        ssl: {
          rejectUnauthorized: false
        }
      }*/
    }),
    AuthModule,
    UsersModule,
    ReportsModule,
    ExpedientesModule,
    ActividadesModule,
    AsesoriasModule,
  ],
})
export class AppModule {}
