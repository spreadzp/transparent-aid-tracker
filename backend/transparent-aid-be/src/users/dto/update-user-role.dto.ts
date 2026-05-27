import { IsEnum, IsNotEmpty } from 'class-validator';

export enum UserRoleEnum {
  DONOR = 'DONOR',
  MODERATOR = 'MODERATOR',
  ADMIN = 'ADMIN',
}

export class UpdateUserRoleDto {
  @IsEnum(UserRoleEnum)
  @IsNotEmpty()
  role!: UserRoleEnum;
}
