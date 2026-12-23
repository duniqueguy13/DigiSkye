import { randomUUID } from "node:crypto";

export type PublicKeyJson = JsonWebKey & {
  kty: "OKP";
  crv: "Ed25519";
  x: string;
};

export type Identity = {
  id: string;
  displayName: string;
  publicKey: PublicKeyJson;
  createdAt: string;
};

export class IdentityStore {
  private readonly identities = new Map<string, Identity>();
  private readonly challenges = new Map<string, { id: string; expiresAt: number }>();
  private readonly sessions = new Map<string, { id: string; expiresAt: number }>();

  add(identity: Identity): void {
    this.identities.set(identity.id, identity);
  }

  clear(): void {
    this.identities.clear();
    this.challenges.clear();
    this.sessions.clear();
  }

  get(id: string): Identity | undefined {
    return this.identities.get(id);
  }

  findByPublicKey(x: string): Identity | undefined {
    return Array.from(this.identities.values()).find((identity) => identity.publicKey.x === x);
  }

  setChallenge(id: string, challenge: string, ttlMs = 60_000): void {
    this.challenges.set(challenge, { id, expiresAt: Date.now() + ttlMs });
  }

  consumeChallenge(id: string, challenge: string): boolean {
    const entry = this.challenges.get(challenge);
    if (!entry || entry.id !== id || entry.expiresAt < Date.now()) {
      return false;
    }

    this.challenges.delete(challenge);
    return true;
  }

  createSession(id: string, ttlMs = 15 * 60_000): string {
    const token = randomUUID();
    this.sessions.set(token, { id, expiresAt: Date.now() + ttlMs });
    return token;
  }

  getSession(token: string): Identity | undefined {
    const session = this.sessions.get(token);
    if (!session || session.expiresAt < Date.now()) {
      if (session) {
        this.sessions.delete(token);
      }
      return undefined;
    }
    return this.identities.get(session.id);
  }
}
