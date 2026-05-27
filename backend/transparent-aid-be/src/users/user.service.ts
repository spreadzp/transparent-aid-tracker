import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { UserRepository } from './user.repository';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UpdateUserPreferencesDto } from './dto/update-user-preferences.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UserStatisticsDto } from './dto/user-statistics.dto';
import { CacheService } from '../cache/cache.service';
import { DidVerificationService } from '../did/did-verification.service';
import { UserCacheKeys } from './cache/user-cache-keys';
import type { DIDVerificationResult } from '../did/did-verification.service';

@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly cacheService: CacheService,
    private readonly didVerificationService: DidVerificationService,
  ) { }

  async findById(id: string): Promise<UserResponseDto> {
    const cacheKey = UserCacheKeys.profile(id);
    const cached = await this.cacheService.get<UserResponseDto>(cacheKey);
    if (cached) {
      return cached;
    }

    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const dto = this.toResponseDto(user);
    await this.cacheService.set(cacheKey, dto, 300000); // 5 minutes
    return dto;
  }

  async findByDid(did: string): Promise<UserResponseDto> {
    const cacheKey = UserCacheKeys.byDid(did);
    const cached = await this.cacheService.get<UserResponseDto>(cacheKey);
    if (cached) {
      return cached;
    }

    const user = await this.userRepository.findByDid(did);
    if (!user) {
      throw new NotFoundException(`User with DID ${did} not found`);
    }

    const dto = this.toResponseDto(user);
    await this.cacheService.set(cacheKey, dto, 300000); // 5 minutes
    return dto;
  }

  async findByEmail(email: string): Promise<UserResponseDto> {
    const cacheKey = UserCacheKeys.byEmail(email);
    const cached = await this.cacheService.get<UserResponseDto>(cacheKey);
    if (cached) {
      return cached;
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException(`User with email ${email} not found`);
    }

    const dto = this.toResponseDto(user);
    await this.cacheService.set(cacheKey, dto, 300000); // 5 minutes
    return dto;
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: any;
    orderBy?: any;
  }): Promise<{ users: UserResponseDto[]; total: number }> {
    const cacheKey = UserCacheKeys.list({
      skip: params.skip,
      take: params.take,
      role: params.where?.role,
    });
    const cached = await this.cacheService.get<{ users: UserResponseDto[]; total: number }>(cacheKey);
    if (cached) {
      return cached;
    }

    const { users, total } = await this.userRepository.findAll(params);
    const result = {
      users: users.map((u) => this.toResponseDto(u)),
      total,
    };
    await this.cacheService.set(cacheKey, result, 300000); // 5 minutes
    return result;
  }

  async updateProfile(
    id: string,
    updateProfileDto: UpdateUserProfileDto,
    userId: string,
  ): Promise<UserResponseDto> {
    try {
      const user = await this.userRepository.findById(id);
      if (!user) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      if (user.id !== userId) {
        throw new BadRequestException('You can only update your own profile');
      }

      const updatedUser = await this.userRepository.updateProfile(id, {
        name: updateProfileDto.name,
        email: updateProfileDto.email,
        walletAddress: updateProfileDto.walletAddress,
      });

      await this.cacheService.del(UserCacheKeys.profile(id));
      await this.cacheService.delPattern(UserCacheKeys.invalidateList());

      return this.toResponseDto(updatedUser);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update profile');
    }
  }

  async getStatistics(id: string): Promise<UserStatisticsDto> {
    const cacheKey = UserCacheKeys.statistics(id);
    const cached = await this.cacheService.get<UserStatisticsDto>(cacheKey);
    if (cached) {
      return cached;
    }

    const statistics = await this.userRepository.getUserStatistics(id);
    if (!statistics) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.cacheService.set(cacheKey, statistics, 600000); // 10 minutes
    return statistics;
  }

  async deleteAccount(id: string, userId: string): Promise<void> {
    try {
      const user = await this.userRepository.findById(id);
      if (!user) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      if (user.id !== userId) {
        throw new BadRequestException('You can only delete your own account');
      }

      await this.userRepository.delete(id);

      await this.cacheService.del(UserCacheKeys.profile(id));
      await this.cacheService.del(UserCacheKeys.statistics(id));
      await this.cacheService.delPattern(UserCacheKeys.invalidateList());
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete account');
    }
  }

  async findByRole(role: string): Promise<UserResponseDto[]> {
    const users = await this.userRepository.findByRole(role);
    return users.map((u) => this.toResponseDto(u));
  }

  async updateRole(
    id: string,
    updateRoleDto: UpdateUserRoleDto,
    requesterId: string,
  ): Promise<UserResponseDto> {
    try {
      const requester = await this.userRepository.findById(requesterId);
      if (!requester) {
        throw new NotFoundException(`Requester not found`);
      }

      if (requester.role !== 'ADMIN') {
        throw new BadRequestException('Only admins can update user roles');
      }

      const user = await this.userRepository.findById(id);
      if (!user) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      const updatedUser = await this.userRepository.updateRole(
        id,
        updateRoleDto.role,
      );

      await this.cacheService.del(UserCacheKeys.profile(id));
      await this.cacheService.delPattern(UserCacheKeys.invalidateList());

      return this.toResponseDto(updatedUser);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update user role');
    }
  }

  async getPreferences(
    id: string,
    userId: string,
  ): Promise<Record<string, any>> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (user.id !== userId) {
      throw new BadRequestException('You can only view your own preferences');
    }

    const preferences = await this.userRepository.getPreferences(id);
    return preferences || {};
  }

  async updatePreferences(
    id: string,
    updatePreferencesDto: UpdateUserPreferencesDto,
    userId: string,
  ): Promise<UserResponseDto> {
    try {
      const user = await this.userRepository.findById(id);
      if (!user) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      if (user.id !== userId) {
        throw new BadRequestException(
          'You can only update your own preferences',
        );
      }

      const updatedUser = await this.userRepository.updatePreferences(
        id,
        updatePreferencesDto.preferences,
      );

      await this.cacheService.del(UserCacheKeys.profile(id));
      await this.cacheService.delPattern(UserCacheKeys.invalidateList());

      return this.toResponseDto(updatedUser);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update preferences');
    }
  }

  async deletePreferenceKey(
    userId: string,
    key: string,
    requesterId: string,
  ): Promise<UserResponseDto> {
    try {
      const user = await this.userRepository.findById(userId);
      if (!user) {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }

      if (user.id !== requesterId) {
        throw new BadRequestException(
          'You can only delete your own preferences',
        );
      }

      const updatedUser = await this.userRepository.deletePreferenceKey(
        userId,
        key,
      );

      await this.cacheService.del(UserCacheKeys.profile(userId));

      return this.toResponseDto(updatedUser);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete preference key');
    }
  }

  async verifyDID(userId: string): Promise<DIDVerificationResult> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    if (!user.did) {
      throw new BadRequestException('User does not have a DID');
    }

    return this.didVerificationService.verifyDID(user.did);
  }

  async resolveDID(userId: string): Promise<any> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    if (!user.did) {
      throw new BadRequestException('User does not have a DID');
    }

    return this.didVerificationService.resolveDID(user.did);
  }

  private toResponseDto(user: any): UserResponseDto {
    return {
      id: user.id,
      did: user.did,
      email: user.email,
      name: user.name,
      walletAddress: user.walletAddress,
      role: user.role,
      preferences: user.preferences,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
