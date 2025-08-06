import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';

// Configuración de la base de datos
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

async function testLogin() {
  try {
    await dataSource.initialize();
    console.log('✅ Conexión a la base de datos establecida');

    // Credenciales de prueba
    const testCredentials = [
      { email: 'admin@nassartrack.com', password: 'admin123' },
      { email: 'abogado@nassartrack.com', password: 'abogado123' },
      { email: 'cliente@nassartrack.com', password: 'cliente123' },
    ];

    for (const cred of testCredentials) {
      console.log(`\n🔍 Probando login para: ${cred.email}`);
      
      try {
        // Buscar usuario
        const user = await dataSource.query(
          `SELECT u.*, ru.nombre as rol_nombre
           FROM usuarios u
           INNER JOIN roles_usuario ru ON u.rol_id = ru.id
           WHERE u.email = $1`,
          [cred.email]
        );

        if (user.length === 0) {
          console.log(`❌ Usuario ${cred.email} no encontrado`);
          continue;
        }

        const userData = user[0];
        console.log(`✅ Usuario encontrado: ${userData.nombres} ${userData.apellidos}`);
        console.log(`📧 Email: ${userData.email}`);
        console.log(`🔑 Contraseña en BD: ${userData.contraseña.substring(0, 20)}...`);
        console.log(`👤 Rol: ${userData.rol_nombre}`);

        // Verificar contraseña
        const isPasswordValid = await bcrypt.compare(cred.password, userData.contraseña);
        console.log(`🔐 Verificación de contraseña: ${isPasswordValid ? '✅ VÁLIDA' : '❌ INVÁLIDA'}`);

        if (isPasswordValid) {
          console.log(`🎉 Login exitoso para ${cred.email}`);
        } else {
          console.log(`💥 Login fallido para ${cred.email}`);
        }

      } catch (error) {
        console.error(`❌ Error probando ${cred.email}:`, error);
      }
    }

  } catch (error) {
    console.error('❌ Error en la prueba:', error);
  } finally {
    await dataSource.destroy();
    console.log('\n🔌 Conexión a la base de datos cerrada');
  }
}

// Ejecutar el script
testLogin().then(() => {
  console.log('🎉 Prueba de login completada');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Error fatal:', error);
  process.exit(1);
}); 