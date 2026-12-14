import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { IsStrongPassword, PASSWORD_MAX } from '../password.policy';

export class SignUpDto {
  @ApiProperty({ example: 'ada@example.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email!: string;

  @ApiProperty({ example: 'Ada Lovelace', minLength: 3, maxLength: 80 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(3, { message: 'Name must be at least 3 characters.' })
  @MaxLength(80, { message: 'Name must be at most 80 characters.' })
  name!: string;

  @ApiProperty({
    example: 'Correct-horse-1',
    minLength: 8,
    maxLength: PASSWORD_MAX,
    description: 'At least 8 characters, with one letter, one number, and one special character.',
  })
  @IsString()
  @IsStrongPassword()
  password!: string;
}
