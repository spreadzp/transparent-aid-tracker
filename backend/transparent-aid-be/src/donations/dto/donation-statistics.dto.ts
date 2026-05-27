import {
  DonationStatus,
  DonationCurrency,
} from '../../../generated/prisma/client';

export class DonationStatisticsDto {
  totalDonations!: number;
  uniqueDonors!: number;
  averageDonation!: number;
  donationCount!: number;
  statusCount!: Record<DonationStatus, number>;
  currencyCount!: Record<DonationCurrency, number>;
}
