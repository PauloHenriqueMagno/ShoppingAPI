import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UserEntity } from '../../infra/persistence/entities/user.orm.entity';
import { UserService } from './user.service';

describe('UserService', () => {
  const usersRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  let service: UserService;

  const user: UserEntity = {
    id: 'user-1',
    name: 'Paulo',
    email: 'paulo@example.com',
    identities: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getRepositoryToken(UserEntity), useValue: usersRepository },
      ],
    }).compile();

    service = moduleRef.get(UserService);
  });

  it('returns the current user profile', async () => {
    usersRepository.findOne.mockResolvedValue(user);

    await expect(service.getMe(user.id)).resolves.toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
    });
  });

  it('throws when the current user is missing', async () => {
    usersRepository.findOne.mockResolvedValue(null);

    await expect(service.getMe(user.id)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects an empty profile update', async () => {
    await expect(service.updateMe(user.id, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updates name and email', async () => {
    usersRepository.findOne.mockResolvedValueOnce({ ...user }).mockResolvedValueOnce(null);
    usersRepository.save.mockImplementation(async value => value);

    await expect(
      service.updateMe(user.id, { name: 'Paulo Henrique', email: 'new@example.com' }),
    ).resolves.toEqual({
      id: user.id,
      name: 'Paulo Henrique',
      email: 'new@example.com',
    });
  });

  it('rejects an email already used by another user', async () => {
    usersRepository.findOne
      .mockResolvedValueOnce({ ...user })
      .mockResolvedValueOnce({ ...user, id: 'user-2' });

    await expect(service.updateMe(user.id, { email: 'taken@example.com' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
});
