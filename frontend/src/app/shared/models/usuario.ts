/** Opción de menú asignada a un perfil (perfil/OpcionResponse.java). */
export interface Opcion {
  id: number;
  nombre: string;
  ruta: string;
  icono: string | null;
  permiso: string | null;
}

export interface Perfil {
  id: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
  opciones: Opcion[];
}

/** Usuario autenticado (usuario/UsuarioResponse.java). */
export interface Usuario {
  id: number;
  nombre: string;
  usuario: string;
  correo: string;
  estado: number;
  perfil: Perfil | null;
}
