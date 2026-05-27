import { PartialType } from '@nestjs/mapped-types';
import { CreateRecipientDto } from './create-recipient.dto';

export class UpdateRecipientDto extends PartialType(CreateRecipientDto) {
  // All fields are optional via PartialType
  // Verified field intentionally excluded to prevent verification status changes via update
  // Verification should be changed through dedicated verification endpoint
}
