// Prueba la lógica de autenticación aislada; sin ella falta comprobar hash y rechazo de credenciales.
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

// Las dependencias falsas permiten controlar cada resultado sin red ni base real.
describe('AuthService', () => {
  let service: AuthService;

  const prisma = { usuario: { findUnique: vi.fn(), create: vi.fn() } };
  const jwt = { signAsync: vi.fn() };
  const config = { get: vi.fn() };

  // Reiniciar implementaciones y llamadas evita que un caso influya en el siguiente.
  beforeEach(async () => {
    vi.resetAllMocks();
    const modulo = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();
    service = modulo.get(AuthService);
  });

  // Comparar con bcrypt verifica que el dato guardado sea un hash utilizable.
  it('register guarda la contraseña con hash, nunca en texto plano', async () => {
    prisma.usuario.create.mockResolvedValue({ id: 1 });

    await service.register({
      email: 'a@b.com',
      nombre: 'Ana',
      password: 'Clave12345',
    });

    // Inspeccionar la escritura revela si por error se guardó la contraseña original.
    const { data } = prisma.usuario.create.mock.calls[0][0];
    expect(data.passwordHash).not.toBe('Clave12345');
    expect(await bcrypt.compare('Clave12345', data.passwordHash)).toBe(true);
  });

  // La firma simulada permite comprobar qué datos irían al token.
  it('login devuelve un token con id, correo y rol', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 7,
      email: 'a@b.com',
      rol: 'TECNICO',
      passwordHash: await bcrypt.hash('Clave12345', 4),
    });
    jwt.signAsync.mockResolvedValue('token-falso');

    const resultado = await service.login({
      email: 'a@b.com',
      password: 'Clave12345',
    });

    // El contenido debe incluir identidad y rol, sin datos de contraseña.
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 7,
      email: 'a@b.com',
      rol: 'TECNICO',
    });
    expect(resultado).toEqual({ accessToken: 'token-falso' });
  });

  // Además del rechazo, se comprueba que jamás se firme un token.
  it('login rechaza una contraseña incorrecta', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      id: 7,
      email: 'a@b.com',
      rol: 'TECNICO',
      passwordHash: await bcrypt.hash('Clave12345', 4),
    });

    await expect(
      service.login({ email: 'a@b.com', password: 'otra-clave' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  // La ausencia de cuenta debe producir el mismo tipo de error que una clave incorrecta.
  it('login rechaza un correo que no existe', async () => {
    prisma.usuario.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ email: 'no@existe.com', password: 'Clave12345' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
