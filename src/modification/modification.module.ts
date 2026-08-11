import { Module } from '@nestjs/common';
import { ModificationService } from './modification.service';
import { ModificationController } from './modification.controller';
import { PrismaService } from 'src/prisma.service';

@Module({
  controllers: [ModificationController],
  providers: [ModificationService, PrismaService],
})
export class ModificationModule {}
