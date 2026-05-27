import { Module } from '@nestjs/common';
import { DidVerificationService } from './did-verification.service';
import { DidController } from './did.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DidController],
  providers: [DidVerificationService],
  exports: [DidVerificationService],
})
export class DidModule { }
