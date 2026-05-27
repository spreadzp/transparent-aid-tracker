import { Module } from '@nestjs/common';
import { RecipientController } from './controllers/recipient.controller';
import { RecipientService } from './services/recipient.service';
import { RecipientRepository } from './repositories/recipient.repository';
import { PrismaModule } from '../prisma/prisma.module';
import { DidModule } from '../did/did.module';

@Module({
  imports: [PrismaModule, DidModule],
  controllers: [RecipientController],
  providers: [RecipientService, RecipientRepository],
  exports: [RecipientService],
})
export class RecipientModule { }
