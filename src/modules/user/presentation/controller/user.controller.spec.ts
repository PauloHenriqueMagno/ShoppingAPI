import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { UserEntity } from '../../infra/persistence/entities/user.orm.entity';
import { UserService } from '../../application/services/user.service';
import { UserController } from './user.controller';

describe('UserController', () => {
  let app: INestApplication;

  const user: UserEntity = {
    id: 'user-1',
    name: 'Paulo',
    email: 'paulo@example.com',
    identities: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const userService = {
    getMe: jest.fn(),
    updateMe: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const moduleFixture = await Test.createTestingModule({
      controllers: [UserController],
      providers: [{ provide: UserService, useValue: userService }],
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
    userService.getMe.mockResolvedValue({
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
    userService.updateMe.mockResolvedValue({
      id: user.id,
      name: 'Paulo Henrique',
      email: 'paulo@example.com',
    });

    const response = await request(app.getHttpServer())
      .patch('/users/me')
      .send({ name: '  Paulo Henrique  ' })
      .expect(200);

    expect(userService.updateMe).toHaveBeenCalledWith(user.id, { name: 'Paulo Henrique' });
    expect(response.body.name).toBe('Paulo Henrique');
  });
});
