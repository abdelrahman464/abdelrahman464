import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { SignInDto } from './dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto';
import { PublicUser, toPublicUser } from '../users/public-user';
import { UsersService } from '../users/users.service';

export type AuthResult = {
  user: PublicUser;
  accessToken: string;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private dummyHash = '';

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyHash = await bcrypt.hash('not-a-real-password', this.cost());
  }

  async signUp(dto: SignUpDto): Promise<AuthResult> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.cost());
    const user = await this.users.create({
      email,
      name: dto.name.trim(),
      passwordHash,
    });
    const publicUser = toPublicUser(user);
    this.logger.log(`Signed up user ${publicUser.id}`);
    return { user: publicUser, accessToken: await this.sign(publicUser) };
  }

  async signIn(dto: SignInDto): Promise<AuthResult> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    const hash = user?.passwordHash ?? this.dummyHash;
    const passwordMatches = hash ? await bcrypt.compare(dto.password, hash) : false;
    if (!user || !passwordMatches) {
      this.logger.warn('Sign-in rejected');
      throw new UnauthorizedException('Invalid email or password.');
    }

    const publicUser = toPublicUser(user);
    this.logger.log(`Signed in user ${publicUser.id}`);
    return { user: publicUser, accessToken: await this.sign(publicUser) };
  }

  async getProfile(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Your session is no longer valid.');
    }
    return toPublicUser(user);
  }

  private cost(): number {
    const raw = Number(this.config.get<string | number>('BCRYPT_COST') ?? 12);
    if (!Number.isInteger(raw) || raw < 4 || raw > 15) {
      return 12;
    }
    return raw;
  }

  private sign(user: PublicUser): Promise<string> {
    return this.jwt.signAsync({ sub: user.id, email: user.email });
  }
}
