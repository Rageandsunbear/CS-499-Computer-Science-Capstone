export class AuthResponse {
  token: string;

  constructor() {
    this.token = '';
  }
}

export interface RegisterResponse {
  message: string;
  user: { name: string; email: string };
}
