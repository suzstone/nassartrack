# Componente de Clientes

## Descripción

El componente `ClientsComponent` es una aplicación Angular que gestiona y muestra una lista de clientes con funcionalidades completas de CRUD, filtrado y paginación. Utiliza la librería Faker para generar datos de prueba realistas.

## Características

### 🎯 Funcionalidades Principales

- **Generación de datos falsos**: Utiliza Faker para crear 248 clientes con datos realistas
- **Gestión de expedientes**: Sistema completo de expedientes con estados y prioridades
- **Paginación**: Muestra 10 clientes por página con navegación
- **Filtrado**: Búsqueda por nombre, email y ubicación
- **Selección múltiple**: Checkbox para seleccionar/deseleccionar clientes
- **Acciones en lote**: Eliminar múltiples clientes seleccionados
- **Favoritos**: Marcar/desmarcar clientes como favoritos
- **Responsive**: Diseño adaptativo para diferentes tamaños de pantalla

### 📊 Datos Generados

Cada cliente incluye:
- **ID único**: Número secuencial
- **Nombre completo**: Generado con Faker
- **Email**: Dirección de correo electrónico válida
- **Ubicación**: Ciudad y país con bandera emoji
- **Expedientes**: Número aleatorio entre 1-50
- **Último expediente**: Código con formato EXP-YYYY-XXXX
- **Estado**: Estado del expediente (Activo, En Revisión, Pendiente, etc.)
- **Prioridad**: Nivel de prioridad (Crítica, Alta, Media, Normal, Baja)
- **Estado de favorito**: Boolean con 30% de probabilidad
- **Imagen**: URL de avatar real generada dinámicamente

### 🖼️ Servicios de Imágenes Utilizados

El componente utiliza múltiples servicios para generar avatares únicos con una estrategia de fallback robusta:

#### Servicios Principales (Orden de Prioridad)
- **Pravatar**: Avatares realistas con 70 variaciones (más confiable)
- **RoboHash**: Robots y gatos generados por hash
- **DiceBear**: Avatares personalizables (Avataaars, Bottts, Pixel Art, Identicon, Initials)
- **Faker Avatars**: Avatares genéricos y legacy (como respaldo)

#### Estrategia de Fallback
El componente implementa una estrategia de fallback en cascada para manejar errores de carga de imágenes:

1. **Intento Principal**: Carga la imagen del servicio seleccionado aleatoriamente
2. **Primer Fallback**: Si falla, intenta con UI Avatars usando las iniciales del cliente
3. **Fallback Final**: Si UI Avatars también falla, usa una imagen local de placeholder

#### Configuración de Imágenes
- **Tamaño**: 40x40 píxeles
- **Formato**: SVG para DiceBear, JPG/PNG para otros servicios
- **Estilo**: Redondeado para consistencia visual
- **Placeholder Local**: `/assets/img/placeholders/profile-placeholder.png`

### 📋 Estados de Expedientes

El sistema incluye 8 estados diferentes con códigos de color:
- **🟢 Activo**: Verde - Expediente en curso
- **🟡 En Revisión**: Amarillo - En proceso de revisión
- **🟠 Pendiente**: Naranja - Esperando acción
- **⚪ Cerrado**: Gris - Expediente finalizado
- **🔘 Archivado**: Gris oscuro - Expediente archivado
- **🔵 En Proceso**: Azul - En desarrollo
- **🔴 Suspendido**: Rojo - Temporalmente detenido
- **🟢 Completado**: Verde esmeralda - Finalizado exitosamente

### 🚨 Niveles de Prioridad

5 niveles de prioridad con indicadores visuales:
- **🔴 Crítica**: Rojo - Requiere atención inmediata
- **🟠 Alta**: Naranja - Alta prioridad
- **🟡 Media**: Amarillo - Prioridad moderada
- **🔵 Normal**: Azul - Prioridad estándar
- **🟢 Baja**: Verde - Baja prioridad

### 🌍 Ubicaciones Soportadas

El componente incluye ubicaciones de:
- **España**: Madrid, Barcelona, Valencia, Sevilla, Bilbao
- **México**: Ciudad de México, Guadalajara, Monterrey
- **Argentina**: Buenos Aires, Córdoba
- **Chile**: Santiago
- **Colombia**: Bogotá, Medellín
- **Perú**: Lima
- **Venezuela**: Caracas
- **Estados Unidos**: Nueva York, Los Ángeles, Miami
- **Canadá**: Toronto, Montreal
- **Reino Unido**: Londres
- **Francia**: París, Marsella
- **Alemania**: Berlín
- **Italia**: Roma, Milán, Bolonia
- **Japón**: Tokio
- **China**: Pekín
- **Australia**: Sídney

## Uso

### Instalación de Dependencias

```bash
npm install @faker-js/faker
```

### Importación del Componente

```typescript
import { ClientsComponent } from './features/clients/clients.component';
```

### Uso en Template

```html
<app-clients></app-clients>
```

## API del Componente

### Propiedades

| Propiedad | Tipo | Descripción |
|-----------|------|-------------|
| `clientes` | `Cliente[]` | Lista completa de clientes |
| `clientesFiltrados` | `Cliente[]` | Lista filtrada de clientes |
| `clientesPaginados` | `Cliente[]` | Clientes de la página actual |
| `elementosSeleccionados` | `number[]` | IDs de clientes seleccionados |
| `paginaActual` | `number` | Número de página actual |
| `totalElementos` | `number` | Total de clientes |
| `totalPaginas` | `number` | Total de páginas |

### Métodos

| Método | Parámetros | Descripción |
|--------|------------|-------------|
| `generarClientesFalsos()` | - | Genera 248 clientes con datos falsos |
| `aplicarFiltros()` | - | Aplica filtros de búsqueda |
| `paginaAnterior()` | - | Navega a la página anterior |
| `paginaSiguiente()` | - | Navega a la página siguiente |
| `seleccionarTodos()` | - | Selecciona/deselecciona todos los clientes |
| `seleccionarCliente(id)` | `number` | Selecciona un cliente específico |
| `eliminarSeleccionados()` | - | Elimina clientes seleccionados |
| `toggleFavorito(cliente)` | `Cliente` | Cambia estado de favorito |
| `formatearMoneda(cantidad)` | `number` | Formatea cantidad como moneda USD |
| `onImageError(event, cliente)` | `Event, Cliente` | Maneja errores de carga de imagen y aplica fallback |
| `onImageLoad(event, cliente)` | `Event, Cliente` | Maneja carga exitosa de imagen |
| `obtenerIniciales(nombre)` | `string` | Extrae iniciales del nombre para placeholders |

### Interfaz Cliente

```typescript
interface Cliente {
  id: number;
  nombre: string;
  email: string;
  ubicacion: string;
  expedientes: number;
  ultimoExpediente: string;
  estado: string;
  prioridad: string;
  esFavorito: boolean;
  imagen: string;
}
```

## Estilos

El componente utiliza:
- **Tailwind CSS**: Para estilos y diseño responsive
- **Dark mode**: Soporte para tema oscuro
- **Iconos SVG**: Iconos personalizados para la interfaz

## Personalización

### Cambiar Número de Clientes

```typescript
// En generarClientesFalsos()
for (let i = 1; i <= 500; i++) { // Cambiar 248 por el número deseado
```

### Cambiar Elementos por Página

```typescript
elementosPorPagina = 20; // Cambiar de 10 a cualquier número
```

### Agregar Nuevas Ubicaciones

```typescript
// En generarUbicacionAleatoria()
const ubicaciones = [
  // ... ubicaciones existentes
  { bandera: '🇧🇷', ciudad: 'São Paulo', pais: 'Brasil' },
  { bandera: '🇧🇷', ciudad: 'Río de Janeiro', pais: 'Brasil' },
];
```

### Personalizar Servicios de Imágenes

```typescript
// En generarImagenAvatar()
const opciones = [
  // ... opciones existentes
  () => `https://api.dicebear.com/7.x/initials/svg?seed=${faker.string.alphanumeric(10)}`, // Iniciales
  () => `https://ui-avatars.com/api/?name=${faker.person.firstName()}&background=random`, // UI Avatars
  () => `https://avatars.dicebear.com/api/human/${faker.string.alphanumeric(10)}.svg`, // Human avatars
];
```

### Usar Solo un Tipo de Avatar

```typescript
// Para usar solo Pravatar
generarImagenAvatar(): string {
  return `https://i.pravatar.cc/150?img=${faker.number.int({ min: 1, max: 70 })}`;
}

// Para usar solo DiceBear
generarImagenAvatar(): string {
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${faker.string.alphanumeric(10)}`;
}
```

## Dependencias

- `@angular/core`: Framework Angular
- `@angular/common`: Directivas comunes (ngFor, ngIf, etc.)
- `@faker-js/faker`: Generación de datos falsos

## Notas de Desarrollo

- El componente es standalone (no requiere módulos adicionales)
- Utiliza OnPush change detection para mejor rendimiento
- Implementa trackBy para optimizar el ngFor
- Los datos se generan al inicializar el componente
- Soporte completo para accesibilidad (ARIA labels, screen readers)

## Ejemplo de Uso Completo

```typescript
// En tu componente padre
export class AppComponent {
  // El componente se inicializa automáticamente
  // y genera los datos falsos
}
```

```html
<!-- En tu template -->
<div class="container mx-auto">
  <app-clients></app-clients>
</div>
``` 