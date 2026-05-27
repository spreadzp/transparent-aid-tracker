import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { RecipientService } from '../services/recipient.service';
import { DidVerificationService } from '../../did/did-verification.service';
import { Prisma } from '../../../generated/prisma/client';

@ApiTags('recipients')
@Controller('api/recipients')
export class RecipientController {
  constructor(
    private readonly recipientService: RecipientService,
    private readonly didVerificationService: DidVerificationService,
  ) { }

  @Get()
  @ApiOperation({ summary: 'Get all recipients with optional filters' })
  @ApiResponse({ status: 200, description: 'Recipients retrieved successfully' })
  @ApiQuery({ name: 'skip', required: false, type: Number, description: 'Number of items to skip' })
  @ApiQuery({ name: 'take', required: false, type: Number, description: 'Number of items to take (max 100)' })
  @ApiQuery({ name: 'verified', required: false, type: Boolean, description: 'Filter by verification status' })
  @ApiQuery({ name: 'region', required: false, type: String, description: 'Filter by region' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search in name and description' })
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('verified') verified?: string,
    @Query('region') region?: string,
    @Query('search') search?: string,
  ) {
    // Validate pagination parameters
    if (skip < 0) {
      throw new BadRequestException('Skip must be >= 0');
    }
    if (take < 1 || take > 100) {
      throw new BadRequestException('Take must be between 1 and 100');
    }

    // Build where clause
    const where: Prisma.RecipientWhereInput = {};

    if (verified !== undefined) {
      where.verified = verified === 'true';
    }

    if (region) {
      where.region = region;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const result = await this.recipientService.findAll({
      skip,
      take,
      where,
      orderBy: { createdAt: 'desc' },
    });

    return {
      statusCode: HttpStatus.OK,
      message: 'Recipients retrieved successfully',
      data: result.recipients,
      meta: {
        total: result.total,
        skip,
        take,
      },
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get recipient by ID' })
  @ApiResponse({ status: 200, description: 'Recipient retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Recipient not found' })
  async findById(@Param('id') id: string) {
    const recipient = await this.recipientService.findById(id);
    return {
      statusCode: HttpStatus.OK,
      message: 'Recipient retrieved successfully',
      data: recipient,
    };
  }

  @Get('did/:did')
  @ApiOperation({ summary: 'Get recipient by DID' })
  @ApiResponse({ status: 200, description: 'Recipient retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Recipient not found' })
  async findByDid(@Param('did') did: string) {
    const recipient = await this.recipientService.findByDid(did);
    return {
      statusCode: HttpStatus.OK,
      message: 'Recipient retrieved successfully',
      data: recipient,
    };
  }

  @Get(':id/campaigns')
  @ApiOperation({ summary: 'Get campaigns for a recipient' })
  @ApiResponse({ status: 200, description: 'Campaigns retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Recipient not found' })
  @ApiQuery({ name: 'skip', required: false, type: Number, description: 'Number of items to skip' })
  @ApiQuery({ name: 'take', required: false, type: Number, description: 'Number of items to take (max 100)' })
  async getCampaigns(
    @Param('id') id: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
  ) {
    // Validate pagination parameters
    if (skip < 0) {
      throw new BadRequestException('Skip must be >= 0');
    }
    if (take < 1 || take > 100) {
      throw new BadRequestException('Take must be between 1 and 100');
    }

    const result = await this.recipientService.getCampaigns(id, { skip, take });
    return {
      statusCode: HttpStatus.OK,
      message: 'Campaigns retrieved successfully',
      data: result.campaigns,
      meta: {
        total: result.total,
        skip,
        take,
      },
    };
  }

  @Get(':id/donations')
  @ApiOperation({ summary: 'Get donations for a recipient' })
  @ApiResponse({ status: 200, description: 'Donations retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Recipient not found' })
  @ApiQuery({ name: 'skip', required: false, type: Number, description: 'Number of items to skip' })
  @ApiQuery({ name: 'take', required: false, type: Number, description: 'Number of items to take (max 100)' })
  async getDonations(
    @Param('id') id: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
  ) {
    // Validate pagination parameters
    if (skip < 0) {
      throw new BadRequestException('Skip must be >= 0');
    }
    if (take < 1 || take > 100) {
      throw new BadRequestException('Take must be between 1 and 100');
    }

    const result = await this.recipientService.getDonations(id, { skip, take });
    return {
      statusCode: HttpStatus.OK,
      message: 'Donations retrieved successfully',
      data: result.donations,
      meta: {
        total: result.total,
        skip,
        take,
      },
    };
  }

  @Post(':did/verify')
  @ApiOperation({ summary: 'Verify DID and save to database' })
  @ApiResponse({ status: 201, description: 'DID verified and saved' })
  async verifyRecipientDID(@Param('did') did: string) {
    const result = await this.didVerificationService.verifyDID(did);
    return {
      statusCode: HttpStatus.CREATED,
      message: 'DID verified and saved',
      data: result,
    };
  }

  @Get('wallet/:walletAddress/did')
  @ApiOperation({ summary: 'Get DID by wallet address' })
  @ApiResponse({ status: 200, description: 'DID retrieved successfully' })
  @ApiResponse({ status: 404, description: 'DID not found for wallet' })
  async getDIDByWallet(@Param('walletAddress') walletAddress: string) {
    const didVerification = await this.didVerificationService.findByWalletAddress(walletAddress);
    if (!didVerification) {
      throw new NotFoundException('DID not found for wallet');
    }
    return {
      statusCode: HttpStatus.OK,
      data: didVerification,
    };
  }
}
