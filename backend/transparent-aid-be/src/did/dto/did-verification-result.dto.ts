export class DidVerificationResultDto {
  did!: string;
  isVerified!: boolean;
  verificationDate!: Date;
  verificationMethod!: string;
  issuer?: string;
  metadata?: Record<string, any>;
}
