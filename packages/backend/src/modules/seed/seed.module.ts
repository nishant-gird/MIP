import { Module } from '@nestjs/common';
import { SeedController } from './seed.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AIModule } from '../ai/ai.module';

@Module({
  imports: [AIModule],
  controllers: [SeedController],
  providers: [PrismaService],
})
export class SeedModule {}
