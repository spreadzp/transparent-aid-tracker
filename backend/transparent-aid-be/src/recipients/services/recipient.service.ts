import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { RecipientRepository } from '../repositories/recipient.repository';
import { CreateRecipientDto } from '../dto/create-recipient.dto';
import { UpdateRecipientDto } from '../dto/update-recipient.dto';
import { RecipientResponseDto } from '../dto/recipient-response.dto';
import { Prisma } from '../../../generated/prisma/client';

@Injectable()
export class RecipientService {
  constructor(private readonly recipientRepository: RecipientRepository) { }

  async create(
    createRecipientDto: CreateRecipientDto,
  ): Promise<RecipientResponseDto> {
    try {
      const recipient = await this.recipientRepository.create({
        ...createRecipientDto,
        verified: false,
        totalReceived: 0,
        donationCount: 0,
      });
      return this.toResponseDto(recipient);
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new BadRequestException('Recipient with this DID already exists');
      }
      throw new BadRequestException('Failed to create recipient');
    }
  }

  async findById(id: string): Promise<RecipientResponseDto> {
    const recipient = await this.recipientRepository.findById(id);
    if (!recipient) {
      throw new NotFoundException(`Recipient with id ${id} not found`);
    }
    return this.toResponseDto(recipient);
  }

  async findByDid(did: string): Promise<RecipientResponseDto> {
    const recipient = await this.recipientRepository.findByDid(did);
    if (!recipient) {
      throw new NotFoundException(`Recipient with DID ${did} not found`);
    }
    return this.toResponseDto(recipient);
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.RecipientWhereInput;
    orderBy?: Prisma.RecipientOrderByWithRelationInput;
  }): Promise<{ recipients: RecipientResponseDto[]; total: number }> {
    const { recipients, total } = await this.recipientRepository.findAll(params);
    return {
      recipients: recipients.map((r) => this.toResponseDto(r)),
      total,
    };
  }

  async update(
    id: string,
    updateRecipientDto: UpdateRecipientDto,
  ): Promise<RecipientResponseDto> {
    try {
      const recipient = await this.recipientRepository.update(
        id,
        updateRecipientDto,
      );
      return this.toResponseDto(recipient);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException('Failed to update recipient');
    }
  }

  async delete(id: string): Promise<RecipientResponseDto> {
    try {
      const recipient = await this.recipientRepository.delete(id);
      return this.toResponseDto(recipient);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException('Failed to delete recipient');
    }
  }

  async markAsVerified(id: string): Promise<RecipientResponseDto> {
    const recipient = await this.recipientRepository.markAsVerified(id);
    if (!recipient) {
      throw new NotFoundException(`Recipient with id ${id} not found`);
    }
    return this.toResponseDto(recipient);
  }

  async getCampaigns(recipientId: string, params: {
    skip?: number;
    take?: number;
  }): Promise<{ campaigns: any[]; total: number }> {
    // Verify recipient exists
    await this.findById(recipientId);
    return this.recipientRepository.getCampaigns(recipientId, params);
  }

  async getDonations(recipientId: string, params: {
    skip?: number;
    take?: number;
  }): Promise<{ donations: any[]; total: number }> {
    // Verify recipient exists
    await this.findById(recipientId);
    return this.recipientRepository.getDonations(recipientId, params);
  }

  private toResponseDto(recipient: any): RecipientResponseDto {
    return {
      id: recipient.id,
      name: recipient.name,
      did: recipient.did,
      verified: recipient.verified,
      region: recipient.region,
      avatar: recipient.avatar,
      description: recipient.description,
      totalReceived: recipient.totalReceived.toNumber(),
      donationCount: recipient.donationCount,
      createdAt: recipient.createdAt,
      updatedAt: recipient.updatedAt,
    };
  }
}
