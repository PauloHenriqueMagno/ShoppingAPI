import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { UserEntity } from '../../infra/persistence/entities/user.orm.entity';
import { UpdateProfileDto } from '../../presentation/dto/update-profile.dto';
import { UserResponseDto } from '../../presentation/dto/user-response.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  async getMe(userId: string): Promise<UserResponseDto> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return UserResponseDto.fromEntity(user);
  }

  async updateMe(userId: string, dto: UpdateProfileDto): Promise<UserResponseDto> {
    if (dto.name === undefined && dto.email === undefined) {
      throw new BadRequestException('At least one of name or email is required');
    }

    const user = await this.usersRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.email !== undefined) {
      const existing = await this.usersRepository.findOne({
        where: { email: dto.email, id: Not(userId) },
      });

      if (existing) {
        throw new ConflictException('Email is already in use');
      }

      user.email = dto.email;
    }

    if (dto.name !== undefined) {
      user.name = dto.name;
    }

    const saved = await this.usersRepository.save(user);
    return UserResponseDto.fromEntity(saved);
  }
}
