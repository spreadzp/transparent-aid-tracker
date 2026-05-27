export class RecipientResponseDto {
  id!: string;
  name!: string;
  did!: string;
  verified!: boolean;
  region!: string | null;
  avatar!: string | null;
  description!: string | null;
  totalReceived!: number;
  donationCount!: number;
  createdAt!: Date;
  updatedAt!: Date;
}
