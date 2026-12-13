// Claims the API places in the JWT (see User.generateJWT on the server).
export interface JwtPayload {
  _id: string;
  email: string;
  name: string;
  exp: number; // seconds since epoch
  iat: number;
}
