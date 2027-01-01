import { hashPassword, verifyPassword } from "better-auth/crypto";
import { DurableObject } from "cloudflare:workers";

// Hashing a password takes about 100 ms of computing time. A normal request may use 10 ms on the
// free plan, a Durable Object 30 seconds. It stores and logs nothing.
export class PasswordHasher extends DurableObject {
  hash(password: string) {
    return hashPassword(password);
  }

  verify(attempt: { hash: string; password: string }) {
    return verifyPassword(attempt);
  }
}
