export class UserResponseDto {
  id!: string;
  did!: string;
  email?: string | null;
  name?: string | null;
  walletAddress?: string | null;
  role!: string;
  preferences?: Record<string, any> | null;
  createdAt!: Date;
  updatedAt!: Date;
}
