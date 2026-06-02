import jwt, { type SignOptions, type Secret } from "jsonwebtoken";
import { config } from "../config.js";

export interface JwtPayload {
  sub: string;
  email: string;
}

export function signJwt(payload: JwtPayload): string {
  const secret: Secret = config.jwtSecret as unknown as Secret;
  const options: SignOptions = { expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign(payload as string | object | Buffer, secret, options);
}

export function verifyJwt(token: string): JwtPayload {
  return jwt.verify(token, config.jwtSecret) as JwtPayload;
}
