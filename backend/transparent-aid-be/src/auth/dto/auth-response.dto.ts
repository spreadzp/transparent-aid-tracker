export class AuthResponseDto {
  accessToken!: string;
  refreshToken!: string;
  user!: {
    id: string;
    email: string | null;
    name: string | null;
    did: string;
  };
}
