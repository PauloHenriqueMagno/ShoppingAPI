import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UserEntity } from './user.entity';

describe('UsersController', () => {
  let app: INestApplication;

  const user: UserEntity = {
    id: 'user-1',
    name: 'Paulo',
    email: 'paulo@example.com',
    identities: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const usersService = {
    getMe: jest.fn(),
    updateMe: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleFixture = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: usersService }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => { getRequest: () => { user: UserEntity } };
        }) => {
          context.switchToHttp().getRequest().user = user;
          return true;
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /users/me', async () => {
    usersService.getMe.mockResolvedValue({
      id: user.id,
      name: user.name,
      email: user.email,
    });

    const response = await request(app.getHttpServer()).get('/users/me').expect(200);

    expect(response.body).toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
    });
  });

  it('PATCH /users/me trims and updates the profile', async () => {
    usersService.updateMe.mockResolvedValue({
      id: user.id,
      name: 'Paulo Henrique',
      email: 'paulo@example.com',
    });

    const response = await request(app.getHttpServer())
      .patch('/users/me')
      .send({ name: '  Paulo Henrique  ' })
      .expect(200);

    expect(usersService.updateMe).toHaveBeenCalledWith(user.id, { name: 'Paulo Henrique' });
    expect(response.body.name).toBe('Paulo Henrique');
  });
});
