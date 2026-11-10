import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { WalletService } from './wallet.service.js';

describe('WalletService', () => {
  let service: WalletService;
  const tx = {
    user: {
      findUnique: vi.fn(),
    },
    wallet: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };
  const prisma = {
    $transaction: vi.fn(
      async (operation: (transaction: typeof tx) => Promise<unknown>) => operation(tx),
    ),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [WalletService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<WalletService>(WalletService);
  });

  it('rejects a deposit when the user does not exist', async () => {
    tx.user.findUnique.mockResolvedValue(null);

    await expect(service.depositByCashier('missing-user', 50, 'cashier-1')).rejects.toThrow(
      NotFoundException,
    );
    expect(tx.wallet.findUnique).not.toHaveBeenCalled();
  });

  it('creates a wallet and credits the deposit for an existing user', async () => {
    tx.user.findUnique.mockResolvedValue({ id: 'existing-user' });
    tx.wallet.findUnique.mockResolvedValue(null);
    tx.wallet.create.mockResolvedValue({ userId: 'existing-user', balance: 0 });
    tx.wallet.update.mockResolvedValue({ balance: 50 });

    await expect(
      service.depositByCashier('existing-user', 50, 'cashier-1'),
    ).resolves.toEqual({
      success: true,
      message: 'Depósito en efectivo acreditado exitosamente.',
      newBalance: 50,
    });

    expect(tx.wallet.create).toHaveBeenCalledWith({
      data: { userId: 'existing-user', balance: 0 },
    });
    expect(tx.wallet.update).toHaveBeenCalledWith({
      where: { userId: 'existing-user' },
      data: { balance: { increment: 50 } },
    });
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
