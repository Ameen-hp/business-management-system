
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  userId: number;
  fullName: string;
  email: string;
  isAdmin: boolean;
}
