import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';

// Configuración de la base de datos (ajusta según tu configuración)
const dataSource = new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'postgres',
  password: 'admin',
  database: 'nassartrack',
  entities: [],
  synchronize: false,
});

// Configuración de contraseñas específicas por usuario
const userPasswords = [
  { email: 'admin@nassartrack.com', password: 'admin123' },
  { email: 'abogado@nassartrack.com', password: 'abogado123' },
  { email: 'cliente@nassartrack.com', password: 'cliente123' },
  // Agrega más usuarios según necesites
];

async function setSpecificPasswords() {
  try {
    await dataSource.initialize();
    console.log('✅ Conexión a la base de datos establecida');

    let updatedCount = 0;
    let notFoundCount = 0;

    for (const userConfig of userPasswords) {
      try {
        // Verificar si el usuario existe
        const existingUser = await dataSource.query(
          'SELECT id, email FROM usuarios WHERE email = $1',
          [userConfig.email]
        );

        if (existingUser.length === 0) {
          console.log(`❌ Usuario ${userConfig.email} no encontrado`);
          notFoundCount++;
          continue;
        }

        // Encriptar la nueva contraseña
        const hashedPassword = await bcrypt.hash(userConfig.password, 10);
        
        // Actualizar la contraseña en la base de datos
        await dataSource.query(
          'UPDATE usuarios SET contraseña = $1 WHERE email = $2',
          [hashedPassword, userConfig.email]
        );

        console.log(`✅ Usuario ${userConfig.email} actualizado con contraseña: ${userConfig.password}`);
        updatedCount++;
      } catch (error) {
        console.error(`❌ Error actualizando usuario ${userConfig.email}:`, error);
      }
    }

    console.log('\n📊 Resumen de la actualización:');
    console.log(`✅ Usuarios actualizados: ${updatedCount}`);
    console.log(`❌ Usuarios no encontrados: ${notFoundCount}`);
    console.log(`📋 Total de usuarios configurados: ${userPasswords.length}`);

    console.log('\n🔑 Contraseñas asignadas:');
    userPasswords.forEach(user => {
      console.log(`   ${user.email}: ${user.password}`);
    });

  } catch (error) {
    console.error('❌ Error en la actualización:', error);
  } finally {
    await dataSource.destroy();
    console.log('🔌 Conexión a la base de datos cerrada');
  }
}

// Ejecutar el script
setSpecificPasswords().then(() => {
  console.log('🎉 Proceso de asignación de contraseñas completado');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Error fatal:', error);
  process.exit(1);
}); 