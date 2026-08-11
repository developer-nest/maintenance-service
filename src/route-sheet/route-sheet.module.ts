import { Module } from '@nestjs/common';
import { RouteSheetService } from './route-sheet.service';
import { RouteSheetController } from './route-sheet.controller';
import { PrismaService } from 'src/prisma.service';

@Module({
  controllers: [RouteSheetController],
  providers: [RouteSheetService, PrismaService],
})
export class RouteSheetModule {}
