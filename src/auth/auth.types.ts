import type { Request } from 'express';
import type { Rol } from '../generated/prisma/client.js';

export interface UsuarioToken {
  sub: number;
  email: string;
  rol: Rol;
}

export type RequestConusuario = Request & { user?: UsuarioToken };
