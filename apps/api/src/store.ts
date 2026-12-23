import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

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
  private readonly database: DatabaseSync;

  constructor(filename = process.env.DIGISKYE_DB ?? "digiskye.db") {
    this.database = new DatabaseSync(filename);
    this.database.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS identities (
        id TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        public_key_x TEXT NOT NULL UNIQUE,
        public_key_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS challenges (
        challenge TEXT PRIMARY KEY,
        digiprint_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        digiprint_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
    `);
  }

  close(): void {
    this.database.close();
  }

  add(identity: Identity): void {
    this.database.prepare(`
      INSERT INTO identities (id, display_name, public_key_x, public_key_json, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      identity.id,
      identity.displayName,
      identity.publicKey.x,
      JSON.stringify(identity.publicKey),
      identity.createdAt,
    );
  }

  clear(): void {
    this.database.exec("DELETE FROM sessions; DELETE FROM challenges; DELETE FROM identities;");
  }

  get(id: string): Identity | undefined {
    const row = this.database.prepare(`
      SELECT id, display_name, public_key_json, created_at
      FROM identities WHERE id = ?
    `).get(id) as
      | { id: string; display_name: string; public_key_json: string; created_at: string }
      | undefined;
    if (!row) return undefined;
    return {
      id: row.id,
      displayName: row.display_name,
      publicKey: JSON.parse(row.public_key_json) as PublicKeyJson,
      createdAt: row.created_at,
    };
  }

  findByPublicKey(x: string): Identity | undefined {
    const row = this.database.prepare(`
      SELECT id FROM identities WHERE public_key_x = ?
    `).get(x) as { id: string } | undefined;
    return row ? this.get(row.id) : undefined;
  }

  setChallenge(id: string, challenge: string, ttlMs = 60_000): void {
    this.database.prepare(`
      INSERT OR REPLACE INTO challenges (challenge, digiprint_id, expires_at)
      VALUES (?, ?, ?)
    `).run(challenge, id, Date.now() + ttlMs);
  }

  consumeChallenge(id: string, challenge: string): boolean {
    const row = this.database.prepare(`
      SELECT digiprint_id, expires_at FROM challenges WHERE challenge = ?
    `).get(challenge) as { digiprint_id: string; expires_at: number } | undefined;
    if (!row || row.digiprint_id !== id || row.expires_at < Date.now()) return false;
    this.database.prepare("DELETE FROM challenges WHERE challenge = ?").run(challenge);
    return true;
  }

  createSession(id: string, ttlMs = 15 * 60_000): string {
    const token = randomUUID();
    this.database.prepare(`
      INSERT INTO sessions (token, digiprint_id, expires_at) VALUES (?, ?, ?)
    `).run(token, id, Date.now() + ttlMs);
    return token;
  }

  getSession(token: string): Identity | undefined {
    const row = this.database.prepare(`
      SELECT digiprint_id, expires_at FROM sessions WHERE token = ?
    `).get(token) as { digiprint_id: string; expires_at: number } | undefined;
    if (!row) return undefined;
    if (row.expires_at < Date.now()) {
      this.database.prepare("DELETE FROM sessions WHERE token = ?").run(token);
      return undefined;
    }
    return this.get(row.digiprint_id);
  }
}
