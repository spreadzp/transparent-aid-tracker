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
  UseInterceptors,
} from '@nestjs/common';
import { CampaignService } from './campaign.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { UpdateCampaignMetadataDto } from './dto/campaign-metadata.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CacheInterceptor } from '../common/interceptors/cache.interceptor';
import { CacheKey, CacheTTL } from '../common/decorators/cache.decorator';
import { CacheService } from '../cache/cache.service';
import { CampaignStatus } from '../../generated/prisma/client';

@Controller('api/campaigns')
export class CampaignController {
  constructor(
    private readonly campaignService: CampaignService,
    private readonly cacheService: CacheService,
  ) { }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() createCampaignDto: CreateCampaignDto, @Request() req: any) {
    const organizerId = req.user.sub;

    // Convert date strings to Date objects
    const processedDto: any = {
      ...createCampaignDto,
      startDate: createCampaignDto.startDate ? new Date(createCampaignDto.startDate) : undefined,
      endDate: createCampaignDto.endDate ? new Date(createCampaignDto.endDate) : undefined,
    };

    const campaign = await this.campaignService.create(
      organizerId,
      processedDto,
    );

    // Invalidate campaign list cache
    await this.cacheService.delPattern('campaigns:list:*');

    return {
      statusCode: HttpStatus.CREATED,
      message: 'Campaign created successfully',
      data: campaign,
    };
  }

  @Get()
  @UseInterceptors(CacheInterceptor)
  @CacheKey('campaigns:list')
  @CacheTTL(300) // 5 minutes
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
    @Query('status') status?: string,
    @Query('organizerId') organizerId?: string,
    @Query('category') category?: string,
    @Query('min_amount') minAmount?: string,
    @Query('max_amount') maxAmount?: string,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
    @Query('search') search?: string,
  ) {
    // Validate pagination parameters
    if (skip < 0) {
      throw new BadRequestException('Skip must be >= 0');
    }
    if (take < 1 || take > 100) {
      throw new BadRequestException('Take must be between 1 and 100');
    }

    // Validate amount range parameters
    if (minAmount && isNaN(parseFloat(minAmount))) {
      throw new BadRequestException('min_amount must be a valid number');
    }
    if (maxAmount && isNaN(parseFloat(maxAmount))) {
      throw new BadRequestException('max_amount must be a valid number');
    }
    if (
      minAmount &&
      maxAmount &&
      parseFloat(minAmount) > parseFloat(maxAmount)
    ) {
      throw new BadRequestException(
        'min_amount must be less than or equal to max_amount',
      );
    }

    // Validate date range parameters
    if (startDate && isNaN(Date.parse(startDate))) {
      throw new BadRequestException('start_date must be a valid ISO date');
    }
    if (endDate && isNaN(Date.parse(endDate))) {
      throw new BadRequestException('end_date must be a valid ISO date');
    }
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      throw new BadRequestException(
        'start_date must be less than or equal to end_date',
      );
    }

    const where: any = {};
    if (status) {
      const statuses = status.split(',').map((s) => s.trim().toUpperCase());
      const validStatuses = statuses.filter((s) => s in CampaignStatus);
      where.status = {
        in: validStatuses as CampaignStatus[],
      };
    }
    if (organizerId) where.organizerId = organizerId;
    if (category) {
      const categories = category.split(',').map((c) => c.trim());
      where.category = {
        in: categories,
        mode: 'insensitive',
      };
    }
    if (minAmount || maxAmount) {
      where.goalAmount = {};
      if (minAmount) {
        where.goalAmount.gte = parseFloat(minAmount);
      }
      if (maxAmount) {
        where.goalAmount.lte = parseFloat(maxAmount);
      }
    }
    if (startDate || endDate) {
      if (startDate) {
        where.startDate = { gte: new Date(startDate) };
      }
      if (endDate) {
        where.endDate = { lte: new Date(endDate) };
      }
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const orderBy: any = { createdAt: 'desc' };

    const result = await this.campaignService.findAll({
      skip,
      take,
      where,
      orderBy,
    });

    return {
      statusCode: HttpStatus.OK,
      data: result.campaigns,
      meta: {
        total: result.total,
        skip,
        take,
      },
    };
  }

  @Get(':id')
  @UseInterceptors(CacheInterceptor)
  @CacheKey('campaign:detail')
  @CacheTTL(600) // 10 minutes
  async findOne(@Param('id') id: string) {
    const campaign = await this.campaignService.findById(id);

    return {
      statusCode: HttpStatus.OK,
      data: campaign,
    };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() updateCampaignDto: UpdateCampaignDto,
    @Request() req: any,
  ) {
    // Convert date strings to Date objects
    const processedDto: any = {
      ...updateCampaignDto,
      startDate: updateCampaignDto.startDate ? new Date(updateCampaignDto.startDate) : undefined,
      endDate: updateCampaignDto.endDate ? new Date(updateCampaignDto.endDate) : undefined,
    };

    const campaign = await this.campaignService.update(
      id,
      processedDto,
      req.user.sub,
    );

    // Invalidate campaign detail and list cache
    await this.cacheService.del(`campaign:detail:${id}`);
    await this.cacheService.delPattern('campaigns:list:*');

    return {
      statusCode: HttpStatus.OK,
      message: 'Campaign updated successfully',
      data: campaign,
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @Request() req: any) {
    await this.campaignService.delete(id, req.user.sub);

    // Invalidate campaign detail and list cache
    await this.cacheService.del(`campaign:detail:${id}`);
    await this.cacheService.delPattern('campaigns:list:*');

    return {
      statusCode: HttpStatus.NO_CONTENT,
      message: 'Campaign deleted successfully',
    };
  }

  @Post(':id/complete')
  @UseGuards(JwtAuthGuard)
  async complete(@Param('id') id: string, @Request() req: any) {
    const campaign = await this.campaignService.updateStatus(
      id,
      'COMPLETED',
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Campaign completed successfully',
      data: campaign,
    };
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string; comment?: string },
    @Request() req: any
  ) {
    const campaign = await this.campaignService.updateStatus(
      id,
      body.status.toUpperCase() as any,
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Campaign status updated successfully',
      data: campaign,
    };
  }

  @Post(':id/start')
  @UseGuards(JwtAuthGuard)
  async start(@Param('id') id: string, @Request() req: any) {
    const campaign = await this.campaignService.start(id, req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'Campaign started successfully',
      data: campaign,
    };
  }

  @Post(':id/cancel')
  async cancel(@Param('id') id: string, @Body() body: { reason?: string }) {
    const campaign = await this.campaignService.cancelCampaign(id, body.reason);

    return {
      statusCode: HttpStatus.OK,
      message: 'Campaign cancelled successfully',
      data: campaign,
    };
  }

  @Post(':id/metadata')
  @UseGuards(JwtAuthGuard)
  async setMetadata(
    @Param('id') id: string,
    @Body() updateMetadataDto: UpdateCampaignMetadataDto,
    @Request() req: any,
  ) {
    const campaign = await this.campaignService.updateMetadata(
      id,
      updateMetadataDto.metadata || {},
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Campaign metadata updated successfully',
      data: campaign,
    };
  }

  @Get(':id/metadata')
  async getMetadata(@Param('id') id: string) {
    const metadata = await this.campaignService.getMetadata(id);

    return {
      statusCode: HttpStatus.OK,
      data: metadata,
    };
  }

  @Patch(':id/metadata')
  @UseGuards(JwtAuthGuard)
  async patchMetadata(
    @Param('id') id: string,
    @Body() updateMetadataDto: UpdateCampaignMetadataDto,
    @Request() req: any,
  ) {
    const campaign = await this.campaignService.updateMetadata(
      id,
      updateMetadataDto.metadata || {},
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Campaign metadata patched successfully',
      data: campaign,
    };
  }

  @Delete(':id/metadata')
  @UseGuards(JwtAuthGuard)
  async deleteMetadata(@Param('id') id: string, @Request() req: any) {
    const campaign = await this.campaignService.deleteMetadata(
      id,
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Campaign metadata deleted successfully',
      data: campaign,
    };
  }

  @Get(':id/stats')
  async getStatistics(@Param('id') id: string) {
    const statistics = await this.campaignService.getStatistics(id);

    return {
      statusCode: HttpStatus.OK,
      data: statistics,
    };
  }

  @Get(':id/donations/stats')
  async getDonationStatistics(@Param('id') id: string) {
    // TODO: Use DonationService when integrated
    // For now, return campaign statistics
    const statistics = await this.campaignService.getStatistics(id);

    return {
      statusCode: HttpStatus.OK,
      data: statistics,
    };
  }

  @Patch(':id/moderator')
  @UseGuards(JwtAuthGuard)
  async assignModerator(
    @Param('id') id: string,
    @Body() body: { moderatorId: string },
    @Request() req: any,
  ) {
    const campaign = await this.campaignService.assignModerator(
      id,
      body.moderatorId,
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Moderator assigned successfully',
      data: campaign,
    };
  }
}
