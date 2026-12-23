import {
  IsEmail,
  IsEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @IsEmpty()
  @MaxLength(80)
  nombre: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;
}
