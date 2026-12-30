import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateProfileDto } from './update-profile.dto';

describe('UpdateProfileDto', () => {
  it('trims name and lowercases email', async () => {
    const dto = plainToInstance(UpdateProfileDto, {
      name: '  Paulo Henrique  ',
      email: '  Paulo@Example.COM  ',
    });

    expect(dto.name).toBe('Paulo Henrique');
    expect(dto.email).toBe('paulo@example.com');
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects an invalid email', async () => {
    const dto = plainToInstance(UpdateProfileDto, { email: 'not-an-email' });
    const errors = await validate(dto);

    expect(errors.some(error => error.property === 'email')).toBe(true);
  });
});
