import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { TasksModule } from './tasks/tasks.module';
import { PrismaModule } from './prisma/prisma.module';
import { EventsGateway } from './gateway/events.gateway';

@Module({
  imports: [PrismaModule, AuthModule, TasksModule],
  providers: [EventsGateway],
})
export class AppModule {}
