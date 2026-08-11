import { Module } from '@nestjs/common';
import { TransportRequestModule } from './transport-request/transport-request.module';
import { RouteSheetModule } from './route-sheet/route-sheet.module';
import { ModificationModule } from './modification/modification.module';

@Module({
  imports: [TransportRequestModule, RouteSheetModule, ModificationModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
