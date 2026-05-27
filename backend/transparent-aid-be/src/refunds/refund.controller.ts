import {
  Controller,
  Post,
  Body,
  HttpStatus,
  Get,
  Param,
  Patch,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
  UseGuards,
  Request,
} from '@nestjs/common';
import { RefundService } from './refund.service';
import { CreateRefundDto } from './dto/create-refund.dto';
import { UpdateRefundDto } from './dto/update-refund.dto';
import { RefundStatus, Prisma } from '../../generated/prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api/refunds')
export class RefundController {
  constructor(private readonly refundService: RefundService) { }

  @Post()
  async create(@Body() createRefundDto: CreateRefundDto) {
    const refund = await this.refundService.create(
      createRefundDto.donationId,
      createRefundDto,
    );

    return {
      statusCode: HttpStatus.CREATED,
      message: 'Refund request created successfully',
      data: refund,
    };
  }

  @Get()
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('status') status?: string,
    @Query('donationId') donationId?: string,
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
      where.status = {
        in: statuses as RefundStatus[],
      };
    }
    if (donationId) where.donationId = donationId;

    const orderBy: any = { createdAt: 'desc' };

    const result = await this.refundService.findAll({
      skip,
      take,
      where,
      orderBy,
    });

    return {
      statusCode: HttpStatus.OK,
      data: result.refunds,
      meta: {
        total: result.total,
        skip,
        take,
      },
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const refund = await this.refundService.findById(id);

    return {
      statusCode: HttpStatus.OK,
      data: refund,
    };
  }

  @Get('donation/:donationId')
  async findByDonation(@Param('donationId') donationId: string) {
    const refunds = await this.refundService.findByDonation(donationId);

    return {
      statusCode: HttpStatus.OK,
      data: refunds,
    };
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateRefundDto: UpdateRefundDto,
  ) {
    const refund = await this.refundService.update(id, updateRefundDto);

    return {
      statusCode: HttpStatus.OK,
      message: 'Refund updated successfully',
      data: refund,
    };
  }

  @Post(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body()
    body: {
      status: RefundStatus;
      transactionHash?: string;
      blockNumber?: string;
      blockTimestamp?: string;
    },
  ) {
    const refund = await this.refundService.updateStatus(
      id,
      body.status,
      body.transactionHash,
      body.blockNumber ? BigInt(body.blockNumber) : undefined,
      body.blockTimestamp ? new Date(body.blockTimestamp) : undefined,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Refund status updated successfully',
      data: refund,
    };
  }

  @Get('donation/:donationId/stats')
  async getStatistics(@Param('donationId') donationId: string) {
    const statistics = await this.refundService.getStatistics(donationId);

    return {
      statusCode: HttpStatus.OK,
      data: statistics,
    };
  }

  @Post(':id/approve')
  @UseGuards(JwtAuthGuard)
  async approve(@Param('id') id: string, @Request() req: any) {
    const refund = await this.refundService.approve(id, req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'Refund approved successfully',
      data: refund,
    };
  }

  @Post(':id/reject')
  @UseGuards(JwtAuthGuard)
  async reject(@Param('id') id: string, @Body() body: { reason?: string }) {
    const refund = await this.refundService.reject(
      id,
      body.reason || 'Refund rejected by moderator',
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Refund rejected successfully',
      data: refund,
    };
  }

  @Post('auto-process')
  async processAutoRefunds() {
    const result = await this.refundService.processAutoRefunds();

    return {
      statusCode: HttpStatus.OK,
      message: 'Auto-refund processing completed',
      data: result,
    };
  }
}
