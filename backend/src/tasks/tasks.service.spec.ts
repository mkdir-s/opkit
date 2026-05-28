import { Test, TestingModule } from '@nestjs/testing';
import { TasksService } from './tasks.service';
import { PrismaService } from '../prisma/prisma.service';
import { EventsGateway } from '../gateway/events.gateway';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

const mockPrisma = {
  task: {
    findMany: jest.fn(),
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

const mockGateway = {
  emitStatusChanged: jest.fn(),
};

describe('TasksService', () => {
  let service: TasksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: EventsGateway, useValue: mockGateway },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return tasks for the user', async () => {
      const tasks = [{ id: '1', title: 'Test', userId: 'user1' }];
      mockPrisma.task.findMany.mockResolvedValue(tasks);

      const result = await service.findAll('user1');
      expect(result).toEqual(tasks);
      expect(mockPrisma.task.findMany).toHaveBeenCalledWith({
        where: { userId: 'user1' },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('create', () => {
    it('should create a new task', async () => {
      const dto = { title: 'New task', description: 'desc' };
      const task = { id: '1', ...dto, userId: 'user1', status: 'TODO' };
      mockPrisma.task.create.mockResolvedValue(task);

      const result = await service.create('user1', dto);
      expect(result).toEqual(task);
    });
  });

  describe('update', () => {
    it('should throw NotFoundException if task not found', async () => {
      mockPrisma.task.findUnique.mockResolvedValue(null);
      await expect(service.update('user1', 'nonexistent', {})).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user does not own the task', async () => {
      mockPrisma.task.findUnique.mockResolvedValue({ id: '1', userId: 'other-user', status: 'TODO' });
      await expect(service.update('user1', '1', {})).rejects.toThrow(ForbiddenException);
    });

    it('should emit status event when status changes', async () => {
      const existing = { id: '1', userId: 'user1', status: 'TODO' };
      const updated = { ...existing, status: 'IN_PROGRESS', updatedAt: new Date() };
      mockPrisma.task.findUnique.mockResolvedValue(existing);
      mockPrisma.task.update.mockResolvedValue(updated);

      await service.update('user1', '1', { status: 'IN_PROGRESS' });
      expect(mockGateway.emitStatusChanged).toHaveBeenCalledWith('1', 'IN_PROGRESS', updated.updatedAt);
    });
  });

  describe('remove', () => {
    it('should delete task owned by user', async () => {
      mockPrisma.task.findUnique.mockResolvedValue({ id: '1', userId: 'user1' });
      mockPrisma.task.delete.mockResolvedValue({});

      const result = await service.remove('user1', '1');
      expect(result).toEqual({ message: 'Task deleted' });
    });
  });
});
