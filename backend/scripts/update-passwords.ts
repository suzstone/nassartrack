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

async function updatePasswords() {
  try {
    await dataSource.initialize();
    console.log('✅ Conexión a la base de datos establecida');

    // Obtener todos los usuarios
    const users = await dataSource.query('SELECT id, email, contraseña FROM usuarios');
    console.log(`📋 Encontrados ${users.length} usuarios para actualizar`);

    let updatedCount = 0;
    let skippedCount = 0;

    for (const user of users) {
      try {
        // Verificar si la contraseña ya está encriptada
        // bcrypt hash siempre empieza con '$2a$', '$2b$', '$2y$' o '$2x$'
        const isAlreadyHashed = user.contraseña.startsWith('$2');
        
        if (isAlreadyHashed) {
          console.log(`⏭️  Usuario ${user.email} ya tiene contraseña encriptada, saltando...`);
          skippedCount++;
          continue;
        }

        // Encriptar la contraseña actual
        const hashedPassword = await bcrypt.hash(user.contraseña, 10);
        
        // Actualizar la contraseña en la base de datos
        await dataSource.query(
          'UPDATE usuarios SET contraseña = $1 WHERE id = $2',
          [hashedPassword, user.id]
        );

        console.log(`✅ Usuario ${user.email} actualizado correctamente`);
        updatedCount++;
      } catch (error) {
        console.error(`❌ Error actualizando usuario ${user.email}:`, error);
      }
    }

    console.log('\n📊 Resumen de la actualización:');
    console.log(`✅ Usuarios actualizados: ${updatedCount}`);
    console.log(`⏭️  Usuarios saltados (ya encriptados): ${skippedCount}`);
    console.log(`📋 Total de usuarios procesados: ${users.length}`);

  } catch (error) {
    console.error('❌ Error en la actualización:', error);
  } finally {
    await dataSource.destroy();
    console.log('🔌 Conexión a la base de datos cerrada');
  }
}

// Ejecutar el script
updatePasswords().then(() => {
  console.log('🎉 Proceso de actualización completado');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Error fatal:', error);
  process.exit(1);
}); 