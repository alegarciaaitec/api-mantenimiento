import {
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcryptjs';
import { Rol } from '../generated/prisma/client.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { UsuarioToken } from './auth.types.js';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const email = this.config.get<string>('ADMIN_EMAIL');
    const password = this.config.get<string>('ADMIN_PASSWORD');

    if (!email || !password) return;

    const existe = await this.prisma.usuario.findUnique({ where: { email } });
    if (existe) return;

    await this.prisma.usuario.create({
      data: {
        email,
        nombre: 'Administrador',
        passwordHash: await bcrypt.hash(password, 10),
        rol: Rol.ADMIN,
      },
    });
    this.logger.log(`Administrador inicial creado: ${email}`);
  }

  async register(dto: RegisterDto) {
    return this.prisma.usuario.create({
      data: {
        email: dto.email,
        nombre: dto.nombre,
        passwordHash: await bcrypt.hash(dto.password, 10),
      },
      select: { id: true, email: true, nombre: true, rol: true },
    });
  }

  async login(dto: LoginDto) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });

    const passwordOk =
      usuario && (await bcrypt.compare(dto.password, usuario.passwordHash));

    if (!usuario || !passwordOk) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const payload: UsuarioToken = {
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    };

    return { accessToken: await this.jwt.signAsync(payload) };
  }
}
