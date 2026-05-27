import {
  Controller,
  Get,
  Param,
  Patch,
  Delete,
  Body,
  HttpStatus,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  UseGuards,
  Request,
  UseInterceptors,
} from '@nestjs/common';
import { UserService } from './user.service';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserPreferencesDto } from './dto/update-user-preferences.dto';
import { DidVerificationResultDto } from '../did/dto/did-verification-result.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CacheInterceptor } from '../common/interceptors/cache.interceptor';
import { CacheKey, CacheTTL } from '../common/decorators/cache.decorator';
import { CacheService } from '../cache/cache.service';

@Controller('api/users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly cacheService: CacheService,
  ) {}

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(CacheInterceptor)
  @CacheKey('user:profile')
  @CacheTTL(600) // 10 minutes
  async getProfile(@Request() req: any) {
    const user = await this.userService.findById(req.user.sub);
    return {
      statusCode: HttpStatus.OK,
      data: user,
    };
  }

  @Get('profile/statistics')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(CacheInterceptor)
  @CacheKey('user:statistics')
  @CacheTTL(300) // 5 minutes
  async getStatistics(@Request() req: any) {
    const statistics = await this.userService.getStatistics(req.user.sub);
    return {
      statusCode: HttpStatus.OK,
      data: statistics,
    };
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @Body() updateProfileDto: UpdateUserProfileDto,
    @Request() req: any,
  ) {
    const user = await this.userService.updateProfile(
      req.user.sub,
      updateProfileDto,
      req.user.sub,
    );

    // Invalidate user profile and statistics cache
    await this.cacheService.del(`user:profile:${req.user.sub}`);
    await this.cacheService.del(`user:statistics:${req.user.sub}`);

    return {
      statusCode: HttpStatus.OK,
      message: 'Profile updated successfully',
      data: user,
    };
  }

  @Delete('profile')
  @UseGuards(JwtAuthGuard)
  async deleteAccount(@Request() req: any) {
    await this.userService.deleteAccount(req.user.sub, req.user.sub);

    return {
      statusCode: HttpStatus.OK,
      message: 'Account deleted successfully',
    };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(@Param('id') id: string) {
    const user = await this.userService.findById(id);
    return {
      statusCode: HttpStatus.OK,
      data: user,
    };
  }

  @Get(':id/statistics')
  @UseGuards(JwtAuthGuard)
  async getUserStatistics(@Param('id') id: string) {
    const statistics = await this.userService.getStatistics(id);
    return {
      statusCode: HttpStatus.OK,
      data: statistics,
    };
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(20), ParseIntPipe) take: number,
  ) {
    const { users, total } = await this.userService.findAll({
      skip,
      take,
    });

    return {
      statusCode: HttpStatus.OK,
      data: users,
      meta: {
        total,
        skip,
        take,
      },
    };
  }

  @Get('role/:role')
  @UseGuards(JwtAuthGuard)
  async findByRole(@Param('role') role: string) {
    const users = await this.userService.findByRole(role);
    return {
      statusCode: HttpStatus.OK,
      data: users,
    };
  }

  @Patch(':id/role')
  @UseGuards(JwtAuthGuard)
  async updateRole(
    @Param('id') id: string,
    @Body() updateRoleDto: UpdateUserRoleDto,
    @Request() req: any,
  ) {
    const user = await this.userService.updateRole(
      id,
      updateRoleDto,
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'User role updated successfully',
      data: user,
    };
  }

  @Get('profile/preferences')
  @UseGuards(JwtAuthGuard)
  async getPreferences(@Request() req: any) {
    const preferences = await this.userService.getPreferences(
      req.user.sub,
      req.user.sub,
    );
    return {
      statusCode: HttpStatus.OK,
      data: preferences,
    };
  }

  @Patch('profile/preferences')
  @UseGuards(JwtAuthGuard)
  async updatePreferences(
    @Body() updatePreferencesDto: UpdateUserPreferencesDto,
    @Request() req: any,
  ) {
    const user = await this.userService.updatePreferences(
      req.user.sub,
      updatePreferencesDto,
      req.user.sub,
    );

    return {
      statusCode: HttpStatus.OK,
      message: 'Preferences updated successfully',
      data: user,
    };
  }

  @Get('profile/did/verify')
  @UseGuards(JwtAuthGuard)
  async verifyDID(@Request() req: any) {
    const verificationResult = await this.userService.verifyDID(req.user.sub);
    return {
      statusCode: HttpStatus.OK,
      data: verificationResult,
    };
  }

  @Get('profile/did/resolve')
  @UseGuards(JwtAuthGuard)
  async resolveDID(@Request() req: any) {
    const didDocument = await this.userService.resolveDID(req.user.sub);
    return {
      statusCode: HttpStatus.OK,
      data: didDocument,
    };
  }

  @Get(':id/did/verify')
  @UseGuards(JwtAuthGuard)
  async verifyUserDID(@Param('id') id: string) {
    const verificationResult = await this.userService.verifyDID(id);
    return {
      statusCode: HttpStatus.OK,
      data: verificationResult,
    };
  }

  @Get(':id/did/resolve')
  @UseGuards(JwtAuthGuard)
  async resolveUserDID(@Param('id') id: string) {
    const didDocument = await this.userService.resolveDID(id);
    return {
      statusCode: HttpStatus.OK,
      data: didDocument,
    };
  }
}
