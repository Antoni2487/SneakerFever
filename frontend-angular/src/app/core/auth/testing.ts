import { Opcion, Usuario } from '../../shared/models/usuario';

/** Usuario de prueba con las opciones de menú indicadas por código de permiso. */
export function usuarioCon(...permisos: string[]): Usuario {
  const rutas: Record<string, string> = {
    CATEGORIAS: '/categorias',
    PRODUCTOS: '/productos',
    VENTAS: '/ventas',
    CLIENTES: '/clientes',
  };
  const opciones: Opcion[] = permisos.map((permiso, i) => ({
    id: i + 1,
    nombre: permiso,
    ruta: rutas[permiso] ?? `/${permiso.toLowerCase()}`,
    icono: null,
    permiso,
  }));
  return {
    id: 1,
    nombre: 'Admin',
    usuario: 'admin',
    correo: 'admin@test.pe',
    estado: 1,
    perfil: { id: 1, nombre: 'Administrador', descripcion: null, estado: true, opciones },
  };
}
