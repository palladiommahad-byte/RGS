import { Global, Module } from '@nestjs/common';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { DatabaseStorageService } from './database-storage.service';
import { FilesController } from './files.controller';
import { StorageService } from './storage.service';

@Global()
@Module({
  controllers: [FilesController],
  providers: [
    {
      provide: StorageService,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) =>
        env().STORAGE_DRIVER === 'database' ? new DatabaseStorageService(prisma) : new StorageService(),
    },
  ],
  exports: [StorageService],
})
export class StorageModule {}
