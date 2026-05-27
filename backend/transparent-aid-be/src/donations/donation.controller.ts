import {
  Controller,
  Post,
  Body,
  HttpStatus,
  Get,
  Param,
  Patch,
  Delete,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
  UseGuards,
  Request,
} from '@nestjs/common';
import { DonationService } from './donation.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DonationStatus } from '../../generated/prisma/client';

@Controller('api/donations')
export class DonationController {
  constructor(private readonly donationService: DonationService) { }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Body() createDonationDto: CreateDonationDto,
    @Request() req: any,
  ) {
    const donorId = req.user.sub;
    const campaignId = createDonationDto.campaignId;

    const donation = await this.donationService.create(donorId, campaignId, {
      amount: createDonationDto.amount,
      currency: createDonationDto.currency,
      transactionHash: createDonationDto.transactionHash,
      blockNumber: createDonationDto.blockNumber
        ? BigInt(createDonationDto.blockNumber)
        : undefined,
      blockTimestamp: createDonationDto.blockTimestamp
        ? new Date(createDonationDto.blockTimestamp)
        : undefined,
      gasUsed: createDonationDto.gasUsed
        ? BigInt(createDonationDto.gasUsed)
        : undefined,
    });

    return {
      statusCode: HttpStatus.CREATED,
      message: 'Donation created successfully',
      data: donation,
    };
  }

  @Get('campaign/:campaignId')
  async findByCampaign(
    @Param('campaignId') campaignId: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('status') status?: string,
  ) {
    // Validate pagination parameters
    if (skip < 0) {
      throw new BadRequestException('Skip must be >= 0');
    }
    if (take < 1 || take > 100) {
      throw new BadRequestException('Take must be between 1 and 100');
    }

    const where: any = { campaignId };
    if (status) {
      const statuses = status.split(',').map((s) => s.trim().toUpperCase());
      where.status = { in: statuses as DonationStatus[] };
    }

    const { donations, total } = await this.donationService.findAll({
      skip,
      take,
      where,
      orderBy: { createdAt: 'desc' },
    });

    return {
      statusCode: HttpStatus.OK,
      data: donations,
      meta: {
        total,
        skip,
        take,
      },
    };
  }

  @Get('user/:userId')
  async findByUser(
    @Param('userId') userId: string,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('status') status?: string,
  ) {
    // Validate pagination parameters
    if (skip < 0) {
      throw new BadRequestException('Skip must be >= 0');
    }
    if (take < 1 || take > 100) {
      throw new BadRequestException('Take must be between 1 and 100');
    }

    const where: any = { donorId: userId };
    if (status) {
      const statuses = status.split(',').map((s) => s.trim().toUpperCase());
      where.status = { in: statuses as DonationStatus[] };
    }

    const { donations, total } = await this.donationService.findAll({
      skip,
      take,
      where,
      orderBy: { createdAt: 'desc' },
    });

    return {
      statusCode: HttpStatus.OK,
      data: donations,
      meta: {
        total,
        skip,
        take,
      },
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const donation = await this.donationService.findById(id);

    return {
      statusCode: HttpStatus.OK,
      data: donation,
    };
  }

  @Get()
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('status') status?: string,
    @Query('donorId') donorId?: string,
    @Query('campaignId') campaignId?: string,
    @Query('currency') currency?: string,
    @Query('min_amount') minAmount?: string,
    @Query('max_amount') maxAmount?: string,
  ) {
    // Validate pagination parameters
    if (skip < 0) {
      throw new BadRequestException('Skip must be >= 0');
    }
    if (take < 1 || take > 100) {
      throw new BadRequestException('Take must be between 1 and 100');
    }

    const where: any = {};
    if (status) {
      const statuses = status.split(',').map((s) => s.trim().toUpperCase());
      where.status = { in: statuses as DonationStatus[] };
    }
    if (donorId) where.donorId = donorId;
    if (campaignId) where.campaignId = campaignId;
    if (currency) {
      const currencies = currency.split(',').map((c) => c.trim().toUpperCase());
      where.currency = { in: currencies };
    }
    if (minAmount && maxAmount) {
      where.amount = {
        gte: parseFloat(minAmount),
        lte: parseFloat(maxAmount),
      };
    }

    const { donations, total } = await this.donationService.findAll({
      skip,
      take,
      where,
      orderBy: { createdAt: 'desc' },
    });

    return {
      statusCode: HttpStatus.OK,
      data: donations,
      meta: {
        total,
        skip,
        take,
      },
    };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() updateDonationDto: UpdateDonationDto,
    @Request() req: any,
  ) {
    const updateData: any = { ...updateDonationDto };

    // Convert string to bigint for blockchain fields
    if (updateDonationDto.blockNumber) {
      updateData.blockNumber = BigInt(updateDonationDto.blockNumber);
    }
    if (updateDonationDto.gasUsed) {
      updateData.gasUsed = BigInt(updateDonationDto.gasUsed);
    }
    if (updateDonationDto.blockTimestamp) {
      updateData.blockTimestamp = new Date(updateDonationDto.blockTimestamp);
    }

    const donation = await this.donationService.update(
      id,
      updateData,
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Donation updated successfully',
      data: donation,
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @Request() req: any) {
    await this.donationService.delete(id, req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'Donation deleted successfully',
    };
  }

  @Patch(':id/confirm')
  @UseGuards(JwtAuthGuard)
  async confirm(
    @Param('id') id: string,
    @Body() body: { transactionHash?: string },
    @Request() req: any,
  ) {
    const donation = await this.donationService.confirmDonation(
      id,
      body.transactionHash,
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Donation confirmed successfully',
      data: donation,
    };
  }

  @Post(':id/complete')
  async complete(@Param('id') id: string) {
    const donation = await this.donationService.completeDonation(id);

    return {
      statusCode: HttpStatus.OK,
      message: 'Donation completed successfully',
      data: donation,
    };
  }

  @Patch(':id/refund')
  @UseGuards(JwtAuthGuard)
  async refund(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @Request() req: any,
  ) {
    const donation = await this.donationService.refundDonation(
      id,
      body.reason,
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Donation refunded successfully',
      data: donation,
    };
  }
}
