export interface User {
  id: number;
  nombre: string;
  email: string;
  rol: 'admin' | 'secretario' | 'voluntario' | 'coordinador';
}

export interface LoginRequest {
  email: string;
  password: string;
}
