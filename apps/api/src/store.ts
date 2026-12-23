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
  private readonly challenges = new Map<string, { challenge: string; expiresAt: number }>();

  add(identity: Identity): void {
    this.identities.set(identity.id, identity);
  }

  get(id: string): Identity | undefined {
    return this.identities.get(id);
  }

  setChallenge(id: string, challenge: string, ttlMs = 60_000): void {
    this.challenges.set(id, {
      challenge,
      expiresAt: Date.now() + ttlMs,
    });
  }

  consumeChallenge(id: string, challenge: string): boolean {
    const entry = this.challenges.get(id);
    if (!entry || entry.challenge !== challenge || entry.expiresAt < Date.now()) {
      return false;
    }

    this.challenges.delete(id);
    return true;
  }
}
