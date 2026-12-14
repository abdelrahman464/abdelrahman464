import { ConflictException } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { UserDocument } from './schemas/user.schema';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const exec = jest.fn();
  const select = jest.fn().mockReturnValue({ exec });
  const findOne = jest.fn().mockReturnValue({ select });
  const findById = jest.fn().mockReturnValue({ exec });
  const create = jest.fn();
  const model = { create, findOne, findById } as unknown as Model<UserDocument>;
  const service = new UsersService(model);

  beforeEach(() => {
    jest.clearAllMocks();
    select.mockReturnValue({ exec });
    findOne.mockReturnValue({ select });
    findById.mockReturnValue({ exec });
  });

  it('turns a duplicate key error into a conflict', async () => {
    create.mockRejectedValue({ code: 11000 });
    await expect(
      service.create({ email: 'ada@example.com', name: 'Ada', passwordHash: 'hash' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rethrows unexpected create errors', async () => {
    create.mockRejectedValue(new Error('boom'));
    await expect(
      service.create({ email: 'ada@example.com', name: 'Ada', passwordHash: 'hash' }),
    ).rejects.toThrow('boom');
  });

  it('looks up email in lowercase and includes the password hash', async () => {
    exec.mockResolvedValue(null);
    await service.findByEmail('Ada@Example.com');
    expect(findOne).toHaveBeenCalledWith({ email: 'ada@example.com' });
    expect(select).toHaveBeenCalledWith('+passwordHash');
  });

  it('does not query an invalid id', async () => {
    await expect(service.findById('not-an-id')).resolves.toBeNull();
    expect(findById).not.toHaveBeenCalled();
  });

  it('queries a valid id', async () => {
    const id = new Types.ObjectId().toString();
    exec.mockResolvedValue(null);
    await service.findById(id);
    expect(findById).toHaveBeenCalledWith(id);
  });
});
