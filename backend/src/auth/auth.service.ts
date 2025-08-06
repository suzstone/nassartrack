import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';

export interface User {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  contraseña: string;
  rol_id: number;
  fecha_creacion: Date;
}

export interface Role {
  id: number;
  nombre: string;
}

export interface CreateUserRequest {
  nombres: string;
  apellidos: string;
  email: string;
  password: string;
  rol_id: number;
  telefono?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  documento_tipo?: string;
  documento_numero?: string;
  // Campos específicos para abogados
  inpre_numero?: string;
  materia?: string;
  universidad?: string;
  anios_experiencia?: number;
  colegiado?: boolean;
  descripcion?: string;
  // Campos específicos para clientes
  profesion?: string;
  estado_civil?: string;
  empresa?: string;
  fuente_contacto?: string;
}

export interface CreateUserResponse {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol_id: number;
  rol: string;
  fecha_creacion: string;
}

export interface UpdateUserRequest {
  nombres?: string;
  apellidos?: string;
  email?: string;
  password?: string;
  rol_id?: number;
  telefono?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  documento_tipo?: string;
  documento_numero?: string;
  // Campos específicos para abogados
  inpre_numero?: string;
  materia?: string;
  universidad?: string;
  anios_experiencia?: number;
  colegiado?: boolean;
  descripcion?: string;
  // Campos específicos para clientes
  profesion?: string;
  estado_civil?: string;
  empresa?: string;
  fuente_contacto?: string;
}

export interface UpdateUserResponse {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol_id: number;
  rol: string;
  fecha_creacion: string;
}

export interface UserDetails {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  rol_id: number;
  rol: string;
  fecha_creacion: string;
  telefono?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  documento_tipo?: string;
  documento_numero?: string;
  // Campos específicos para abogados
  inpre_numero?: string;
  materia?: string;
  universidad?: string;
  anios_experiencia?: number;
  colegiado?: boolean;
  descripcion?: string;
  // Campos específicos para clientes
  profesion?: string;
  estado_civil?: string;
  empresa?: string;
  fuente_contacto?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private dataSource: DataSource,
  ) {
    console.log('AuthService constructor - DataSource available:', !!this.dataSource);
  }

  async validateUser(email: string, password: string): Promise<any> {
    try {
      // Query real para obtener usuario por email
      const query = `
        SELECT u.*, ru.nombre as rol_nombre
        FROM usuarios u
        INNER JOIN roles_usuario ru ON u.rol_id = ru.id
        WHERE u.email = $1
      `;
      
      const result = await this.dataSource.query(query, [email]);
      
      if (result.length === 0) {
        return null;
      }

      const user = result[0];
      
      // Verificar contraseña usando bcrypt para contraseñas encriptadas
      const isPasswordValid = await bcrypt.compare(password, user.contraseña);
      if (isPasswordValid) {
        const { contraseña, ...result } = user;
        return {
          ...result,
          nombre_completo: `${user.nombres} ${user.apellidos}`,
          rol: user.rol_nombre || 'Sin rol',
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error al validar usuario:', error);
      return null;
    }
  }

  async login(user: any) {
    const payload = { 
      email: user.email, 
      sub: user.id, 
      nombres: user.nombres,
      apellidos: user.apellidos,
      rol_id: user.rol_id,
      rol: user.rol_nombre || 'Sin rol',
    };
    
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        nombres: user.nombres,
        apellidos: user.apellidos,
        nombre_completo: `${user.nombres} ${user.apellidos}`,
        rol_id: user.rol_id,
        rol: user.rol_nombre || 'Sin rol',
      },
    };
  }

  async validateToken(token: string): Promise<any> {
    try {
      const payload = this.jwtService.verify(token);
      
      // Query real para obtener usuario por ID
      const query = `
        SELECT u.*, ru.nombre as rol_nombre
        FROM usuarios u
        INNER JOIN roles_usuario ru ON u.rol_id = ru.id
        WHERE u.id = $1
      `;
      
      const result = await this.dataSource.query(query, [payload.sub]);
      
      if (result.length === 0) {
        throw new UnauthorizedException('Usuario no encontrado');
      }
      
      const user = result[0];
      const { contraseña, ...userWithoutPassword } = user;
      
      return {
        ...userWithoutPassword,
        nombre_completo: `${user.nombres} ${user.apellidos}`,
        rol: user.rol_nombre || 'Sin rol',
      };
    } catch (error) {
      throw new UnauthorizedException('Token inválido');
    }
  }

  async logout(token: string): Promise<{ message: string }> {
    // En una implementación real, aquí se invalidaría el token
    // Por ahora solo retornamos un mensaje de éxito
    return { message: 'Sesión cerrada exitosamente' };
  }

  async createUser(createUserRequest: CreateUserRequest): Promise<CreateUserResponse> {
    console.log('Datos recibidos para crear usuario:', createUserRequest);
    
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verificar si el email ya existe
      const existingUser = await queryRunner.query(
        'SELECT id FROM usuarios WHERE email = $1',
        [createUserRequest.email]
      );

      if (existingUser.length > 0) {
        throw new ConflictException('El email ya está registrado');
      }

      // Verificar que el rol existe
      const roleExists = await queryRunner.query(
        'SELECT id, nombre FROM roles_usuario WHERE id = $1',
        [createUserRequest.rol_id]
      );

      if (roleExists.length === 0) {
        throw new ConflictException('El rol especificado no existe');
      }

      // Encriptar contraseña
      const hashedPassword = await bcrypt.hash(createUserRequest.password, 10);

      // Crear usuario
      const userResult = await queryRunner.query(
        `INSERT INTO usuarios (nombres, apellidos, email, contraseña, rol_id, fecha_creacion)
         VALUES ($1, $2, $3, $4, $5, NOW())
         RETURNING id, nombres, apellidos, email, rol_id, fecha_creacion`,
        [
          createUserRequest.nombres,
          createUserRequest.apellidos,
          createUserRequest.email,
          hashedPassword,
          createUserRequest.rol_id
        ]
      );

      const newUser = userResult[0];

      // Crear perfil de usuario
      const perfilResult = await queryRunner.query(
        `INSERT INTO perfiles_usuario (id_usuario, documento_tipo, documento_numero, telefono, direccion, fecha_nacimiento, fecha_creacion)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING id`,
                 [
           newUser.id,
           createUserRequest.documento_tipo || '',
           createUserRequest.documento_numero || '',
           createUserRequest.telefono || '',
           createUserRequest.direccion || '',
           createUserRequest.fecha_nacimiento === '' ? null : createUserRequest.fecha_nacimiento || null
         ]
      );

      const perfilId = perfilResult[0].id;

      // Si es abogado, crear registro en tabla abogados con datos específicos
      if (createUserRequest.rol_id == 2) {
        console.log('Creando registro de abogado con datos:', {
          perfilId,
          inpre_numero: createUserRequest.inpre_numero,
          materia: createUserRequest.materia,
          universidad: createUserRequest.universidad,
          anios_experiencia: createUserRequest.anios_experiencia,
          colegiado: createUserRequest.colegiado,
          descripcion: createUserRequest.descripcion
        });
        
        try {
          const abogadoResult = await queryRunner.query(
            `INSERT INTO abogados (id_perfil, inpre_numero, materia, universidad, anios_experiencia, colegiado, descripcion, fecha_creacion)
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
             RETURNING id`,
            [
              perfilId,
              createUserRequest.inpre_numero || '',
              createUserRequest.materia || '',
              createUserRequest.universidad || '',
              createUserRequest.anios_experiencia || 0,
              createUserRequest.colegiado || false,
              createUserRequest.descripcion || ''
            ]
          );
          
          console.log('Registro de abogado creado exitosamente:', abogadoResult[0]);
        } catch (error) {
          console.error('Error al crear registro de abogado:', error);
          throw error;
        }
      }

      // Si es cliente, crear registro en tabla clientes con datos específicos
      if (createUserRequest.rol_id == 3) {
        await queryRunner.query(
          `INSERT INTO clientes (id_perfil, profesion, estado_civil, empresa, fuente_contacto)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            perfilId,
            createUserRequest.profesion || '',
            createUserRequest.estado_civil || '',
            createUserRequest.empresa || '',
            createUserRequest.fuente_contacto || ''
          ]
        );
      }

      await queryRunner.commitTransaction();

      return {
        id: newUser.id,
        nombres: newUser.nombres,
        apellidos: newUser.apellidos,
        email: newUser.email,
        rol_id: newUser.rol_id,
        rol: roleExists[0].nombre,
        fecha_creacion: newUser.fecha_creacion
      };

    } catch (error) {
      console.error('Error en updateUser:', error);
      console.error('Stack trace:', error.stack);
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getRoles(): Promise<{ id: number; nombre: string }[]> {
    try {
      console.log('getRoles called - DataSource available:', !!this.dataSource);
      const roles = await this.dataSource.query(
        'SELECT id, nombre FROM roles_usuario ORDER BY id'
      );
      console.log('getRoles result:', roles);
      return roles;
    } catch (error) {
      console.error('Error in getRoles:', error);
      throw error;
    }
  }

  async getUserById(userId: number): Promise<UserDetails> {
    try {
      console.log('Buscando usuario con ID:', userId);
      
      const query = `
        SELECT 
          u.id,
          u.nombres,
          u.apellidos,
          u.email,
          u.rol_id,
          r.nombre as rol,
          u.fecha_creacion,
          p.telefono,
          p.direccion,
          p.fecha_nacimiento,
          p.documento_tipo,
          p.documento_numero,
          a.inpre_numero,
          a.materia,
          a.universidad,
          a.anios_experiencia,
          a.colegiado,
          a.descripcion,
          c.profesion,
          c.estado_civil,
          c.empresa,
          c.fuente_contacto
        FROM usuarios u
        LEFT JOIN roles_usuario r ON u.rol_id = r.id
        LEFT JOIN perfiles_usuario p ON u.id = p.id_usuario
        LEFT JOIN abogados a ON p.id = a.id_perfil
        LEFT JOIN clientes c ON p.id = c.id_perfil
        WHERE u.id = $1
      `;
      
      console.log('Ejecutando query:', query);
      const result = await this.dataSource.query(query, [userId]);
      console.log('Resultado de la query:', result);
      
      if (result.length === 0) {
        throw new Error('Usuario no encontrado');
      }
      
      const userDetails = result[0];
      console.log('Usuario encontrado:', userDetails);
      
      return userDetails;
    } catch (error) {
      console.error('Error al obtener usuario por ID:', error);
      throw error;
    }
  }

  async updateUser(userId: number, updateUserRequest: UpdateUserRequest): Promise<UpdateUserResponse> {
    console.log('Datos recibidos para actualizar usuario:', { userId, updateUserRequest });
    
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      console.log('Iniciando transacción para actualizar usuario ID:', userId);
      // Verificar que el usuario existe
      const existingUser = await queryRunner.query(
        'SELECT id, rol_id FROM usuarios WHERE id = $1',
        [userId]
      );

      if (existingUser.length === 0) {
        throw new Error('Usuario no encontrado');
      }

      const currentUser = existingUser[0];

      // Si se está actualizando el email, verificar que no exista otro usuario con ese email
      if (updateUserRequest.email && updateUserRequest.email !== currentUser.email) {
        const emailExists = await queryRunner.query(
          'SELECT id FROM usuarios WHERE email = $1 AND id != $2',
          [updateUserRequest.email, userId]
        );

        if (emailExists.length > 0) {
          throw new ConflictException('El email ya está registrado por otro usuario');
        }
      }

      // Si se está actualizando el rol, verificar que el rol existe
      if (updateUserRequest.rol_id) {
        const roleExists = await queryRunner.query(
          'SELECT id, nombre FROM roles_usuario WHERE id = $1',
          [updateUserRequest.rol_id]
        );

        if (roleExists.length === 0) {
          throw new ConflictException('El rol especificado no existe');
        }
      }

      // Actualizar usuario
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (updateUserRequest.nombres) {
        updateFields.push(`nombres = $${paramIndex++}`);
        updateValues.push(updateUserRequest.nombres);
      }

      if (updateUserRequest.apellidos) {
        updateFields.push(`apellidos = $${paramIndex++}`);
        updateValues.push(updateUserRequest.apellidos);
      }

      if (updateUserRequest.email) {
        updateFields.push(`email = $${paramIndex++}`);
        updateValues.push(updateUserRequest.email);
      }

      if (updateUserRequest.password) {
        const hashedPassword = await bcrypt.hash(updateUserRequest.password, 10);
        updateFields.push(`contraseña = $${paramIndex++}`);
        updateValues.push(hashedPassword);
      }

      if (updateUserRequest.rol_id) {
        updateFields.push(`rol_id = $${paramIndex++}`);
        updateValues.push(updateUserRequest.rol_id);
      }

      if (updateFields.length > 0) {
        updateValues.push(userId);
        const userUpdateQuery = `
          UPDATE usuarios 
          SET ${updateFields.join(', ')}
          WHERE id = $${paramIndex}
          RETURNING id, nombres, apellidos, email, rol_id, fecha_creacion
        `;
        
        const userResult = await queryRunner.query(userUpdateQuery, updateValues);
        console.log('Usuario actualizado:', userResult[0]);
      }

      // Obtener el perfil del usuario
      const perfilResult = await queryRunner.query(
        'SELECT id FROM perfiles_usuario WHERE id_usuario = $1',
        [userId]
      );

      if (perfilResult.length > 0) {
        const perfilId = perfilResult[0].id;

                 // Actualizar perfil de usuario
         const perfilUpdateFields: string[] = [];
         const perfilUpdateValues: any[] = [];
         let perfilParamIndex = 1;
         
         console.log('Campos de perfil a actualizar:', {
           telefono: updateUserRequest.telefono,
           direccion: updateUserRequest.direccion,
           fecha_nacimiento: updateUserRequest.fecha_nacimiento,
           documento_tipo: updateUserRequest.documento_tipo,
           documento_numero: updateUserRequest.documento_numero
         });

        if (updateUserRequest.telefono !== undefined) {
          perfilUpdateFields.push(`telefono = $${perfilParamIndex++}`);
          perfilUpdateValues.push(updateUserRequest.telefono);
        }

        if (updateUserRequest.direccion !== undefined) {
          perfilUpdateFields.push(`direccion = $${perfilParamIndex++}`);
          perfilUpdateValues.push(updateUserRequest.direccion);
        }

                 if (updateUserRequest.fecha_nacimiento !== undefined) {
           perfilUpdateFields.push(`fecha_nacimiento = $${perfilParamIndex++}`);
           // Convertir cadena vacía a null para campos de fecha
           const fechaValue = updateUserRequest.fecha_nacimiento === '' ? null : updateUserRequest.fecha_nacimiento;
           console.log('Actualizando fecha_nacimiento:', fechaValue);
           perfilUpdateValues.push(fechaValue);
         }

        if (updateUserRequest.documento_tipo !== undefined) {
          perfilUpdateFields.push(`documento_tipo = $${perfilParamIndex++}`);
          perfilUpdateValues.push(updateUserRequest.documento_tipo);
        }

        if (updateUserRequest.documento_numero !== undefined) {
          perfilUpdateFields.push(`documento_numero = $${perfilParamIndex++}`);
          perfilUpdateValues.push(updateUserRequest.documento_numero);
        }

                 if (perfilUpdateFields.length > 0) {
           perfilUpdateValues.push(perfilId);
           const perfilUpdateQuery = `
             UPDATE perfiles_usuario 
             SET ${perfilUpdateFields.join(', ')}
             WHERE id = $${perfilParamIndex}
           `;
           
           console.log('Query de actualización de perfil:', perfilUpdateQuery);
           console.log('Valores de perfil:', perfilUpdateValues);
           await queryRunner.query(perfilUpdateQuery, perfilUpdateValues);
           console.log('Perfil actualizado exitosamente');
         } else {
           console.log('No hay campos de perfil para actualizar');
         }

        // Actualizar datos específicos de abogado si es abogado
        if (currentUser.rol_id === 2 || updateUserRequest.rol_id === 2) {
          const abogadoExists = await queryRunner.query(
            'SELECT id FROM abogados WHERE id_perfil = $1',
            [perfilId]
          );

          if (abogadoExists.length > 0) {
            // Actualizar abogado existente
            const abogadoUpdateFields: string[] = [];
            const abogadoUpdateValues: any[] = [];
            let abogadoParamIndex = 1;

            if (updateUserRequest.inpre_numero !== undefined) {
              abogadoUpdateFields.push(`inpre_numero = $${abogadoParamIndex++}`);
              abogadoUpdateValues.push(updateUserRequest.inpre_numero);
            }

            if (updateUserRequest.materia !== undefined) {
              abogadoUpdateFields.push(`materia = $${abogadoParamIndex++}`);
              abogadoUpdateValues.push(updateUserRequest.materia);
            }

            if (updateUserRequest.universidad !== undefined) {
              abogadoUpdateFields.push(`universidad = $${abogadoParamIndex++}`);
              abogadoUpdateValues.push(updateUserRequest.universidad);
            }

            if (updateUserRequest.anios_experiencia !== undefined) {
              abogadoUpdateFields.push(`anios_experiencia = $${abogadoParamIndex++}`);
              abogadoUpdateValues.push(updateUserRequest.anios_experiencia);
            }

            if (updateUserRequest.colegiado !== undefined) {
              abogadoUpdateFields.push(`colegiado = $${abogadoParamIndex++}`);
              abogadoUpdateValues.push(updateUserRequest.colegiado);
            }

            if (updateUserRequest.descripcion !== undefined) {
              abogadoUpdateFields.push(`descripcion = $${abogadoParamIndex++}`);
              abogadoUpdateValues.push(updateUserRequest.descripcion);
            }

            if (abogadoUpdateFields.length > 0) {
              abogadoUpdateValues.push(abogadoExists[0].id);
              const abogadoUpdateQuery = `
                UPDATE abogados 
                SET ${abogadoUpdateFields.join(', ')}
                WHERE id = $${abogadoParamIndex}
              `;
              
              await queryRunner.query(abogadoUpdateQuery, abogadoUpdateValues);
              console.log('Datos de abogado actualizados');
            }
          } else if (updateUserRequest.rol_id === 2) {
            // Crear nuevo registro de abogado
            await queryRunner.query(
              `INSERT INTO abogados (id_perfil, inpre_numero, materia, universidad, anios_experiencia, colegiado, descripcion, fecha_creacion)
               VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
              [
                perfilId,
                updateUserRequest.inpre_numero || '',
                updateUserRequest.materia || '',
                updateUserRequest.universidad || '',
                updateUserRequest.anios_experiencia || 0,
                updateUserRequest.colegiado || false,
                updateUserRequest.descripcion || ''
              ]
            );
            console.log('Nuevo registro de abogado creado');
          }
        }

        // Actualizar datos específicos de cliente si es cliente
        if (currentUser.rol_id === 3 || updateUserRequest.rol_id === 3) {
          const clienteExists = await queryRunner.query(
            'SELECT id FROM clientes WHERE id_perfil = $1',
            [perfilId]
          );

          if (clienteExists.length > 0) {
            // Actualizar cliente existente
            const clienteUpdateFields: string[] = [];
            const clienteUpdateValues: any[] = [];
            let clienteParamIndex = 1;

            if (updateUserRequest.profesion !== undefined) {
              clienteUpdateFields.push(`profesion = $${clienteParamIndex++}`);
              clienteUpdateValues.push(updateUserRequest.profesion);
            }

            if (updateUserRequest.estado_civil !== undefined) {
              clienteUpdateFields.push(`estado_civil = $${clienteParamIndex++}`);
              clienteUpdateValues.push(updateUserRequest.estado_civil);
            }

            if (updateUserRequest.empresa !== undefined) {
              clienteUpdateFields.push(`empresa = $${clienteParamIndex++}`);
              clienteUpdateValues.push(updateUserRequest.empresa);
            }

            if (updateUserRequest.fuente_contacto !== undefined) {
              clienteUpdateFields.push(`fuente_contacto = $${clienteParamIndex++}`);
              clienteUpdateValues.push(updateUserRequest.fuente_contacto);
            }

            if (clienteUpdateFields.length > 0) {
              clienteUpdateValues.push(clienteExists[0].id);
              const clienteUpdateQuery = `
                UPDATE clientes 
                SET ${clienteUpdateFields.join(', ')}
                WHERE id = $${clienteParamIndex}
              `;
              
              await queryRunner.query(clienteUpdateQuery, clienteUpdateValues);
              console.log('Datos de cliente actualizados');
            }
          } else if (updateUserRequest.rol_id === 3) {
            // Crear nuevo registro de cliente
            await queryRunner.query(
              `INSERT INTO clientes (id_perfil, profesion, estado_civil, empresa, fuente_contacto)
               VALUES ($1, $2, $3, $4, $5)`,
              [
                perfilId,
                updateUserRequest.profesion || '',
                updateUserRequest.estado_civil || '',
                updateUserRequest.empresa || '',
                updateUserRequest.fuente_contacto || ''
              ]
            );
            console.log('Nuevo registro de cliente creado');
          }
        }
      }

             await queryRunner.commitTransaction();

       // Obtener el usuario actualizado directamente de la base de datos
       const updatedUserQuery = `
         SELECT 
           u.id,
           u.nombres,
           u.apellidos,
           u.email,
           u.rol_id,
           r.nombre as rol,
           u.fecha_creacion
         FROM usuarios u
         LEFT JOIN roles_usuario r ON u.rol_id = r.id
         WHERE u.id = $1
       `;
       
       const updatedUserResult = await this.dataSource.query(updatedUserQuery, [userId]);
       const updatedUser = updatedUserResult[0];

       return {
         id: updatedUser.id,
         nombres: updatedUser.nombres,
         apellidos: updatedUser.apellidos,
         email: updatedUser.email,
         rol_id: updatedUser.rol_id,
         rol: updatedUser.rol,
         fecha_creacion: updatedUser.fecha_creacion
       };

    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
} 