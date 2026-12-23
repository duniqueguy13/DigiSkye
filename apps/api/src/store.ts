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
      CREATE TABLE IF NOT EXISTS invitations (
        token TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS connections (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        peer_id TEXT NOT NULL,
        status TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS permissions (
        connection_id TEXT NOT NULL,
        capability TEXT NOT NULL,
        allowed INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (connection_id, capability)
      );
      CREATE TABLE IF NOT EXISTS vault_items (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        item_type TEXT NOT NULL,
        ciphertext TEXT NOT NULL,
        iv TEXT NOT NULL,
        kdf_salt TEXT NOT NULL,
        kdf_iterations INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS audit_events (
        id TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL,
        action TEXT NOT NULL,
        target_id TEXT,
        details TEXT NOT NULL,
        created_at TEXT NOT NULL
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
    this.database.exec(
      "DELETE FROM audit_events; DELETE FROM vault_items; DELETE FROM permissions; DELETE FROM connections; DELETE FROM invitations; DELETE FROM sessions; DELETE FROM challenges; DELETE FROM identities;",
    );
  }

  createInvitation(ownerId: string, ttlMs = 15 * 60_000): string {
    const token = randomUUID();
    this.database.prepare(`
      INSERT INTO invitations (token, owner_id, expires_at, created_at)
      VALUES (?, ?, ?, ?)
    `).run(token, ownerId, Date.now() + ttlMs, new Date().toISOString());
    return token;
  }

  getInvitation(token: string): { token: string; ownerId: string; expiresAt: number } | undefined {
    const row = this.database.prepare(`
      SELECT token, owner_id, expires_at FROM invitations WHERE token = ?
    `).get(token) as { token: string; owner_id: string; expires_at: number } | undefined;
    if (!row || row.expires_at < Date.now()) return undefined;
    return { token: row.token, ownerId: row.owner_id, expiresAt: row.expires_at };
  }

  createConnection(ownerId: string, peerId: string): string {
    const id = randomUUID();
    this.database.prepare(`
      INSERT INTO connections (id, owner_id, peer_id, status, updated_at)
      VALUES (?, ?, ?, 'pending', ?)
    `).run(id, ownerId, peerId, new Date().toISOString());
    for (const capability of ["messages", "voice", "video", "files"]) {
      this.database.prepare(`
        INSERT INTO permissions (connection_id, capability, allowed)
        VALUES (?, ?, 0)
      `).run(id, capability);
    }
    return id;
  }

  getConnection(id: string): {
    id: string;
    ownerId: string;
    peerId: string;
    status: string;
  } | undefined {
    const row = this.database.prepare(`
      SELECT id, owner_id, peer_id, status FROM connections WHERE id = ?
    `).get(id) as
      | { id: string; owner_id: string; peer_id: string; status: string }
      | undefined;
    if (!row) return undefined;
    return { id: row.id, ownerId: row.owner_id, peerId: row.peer_id, status: row.status };
  }

  setConnectionStatus(id: string, status: "approved" | "rejected" | "paused" | "blocked" | "revoked"): boolean {
    const result = this.database.prepare(`
      UPDATE connections SET status = ?, updated_at = ? WHERE id = ?
    `).run(status, new Date().toISOString(), id);
    return result.changes === 1;
  }

  setPermission(connectionId: string, capability: "messages" | "voice" | "video" | "files", allowed: boolean): boolean {
    const result = this.database.prepare(`
      UPDATE permissions SET allowed = ? WHERE connection_id = ? AND capability = ?
    `).run(allowed ? 1 : 0, connectionId, capability);
    return result.changes === 1;
  }

  isPermissionAllowed(connectionId: string, capability: string): boolean {
    if (!["messages", "voice", "video", "files"].includes(capability)) return false;
    const row = this.database.prepare(`
      SELECT allowed FROM permissions WHERE connection_id = ? AND capability = ?
    `).get(connectionId, capability) as { allowed: number } | undefined;
    if (!row || row.allowed !== 1) return false;
    const connection = this.getConnection(connectionId);
    return connection?.status === "approved";
  }

  addVaultItem(item: {
    ownerId: string;
    itemType: "contact" | "note";
    ciphertext: string;
    iv: string;
    kdfSalt: string;
    kdfIterations: number;
  }): string {
    const id = randomUUID();
    this.database.prepare(`
      INSERT INTO vault_items (
        id, owner_id, item_type, ciphertext, iv, kdf_salt, kdf_iterations, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      item.ownerId,
      item.itemType,
      item.ciphertext,
      item.iv,
      item.kdfSalt,
      item.kdfIterations,
      new Date().toISOString(),
    );
    return id;
  }

  getVaultItems(ownerId: string): Array<{
    id: string;
    itemType: "contact" | "note";
    ciphertext: string;
    iv: string;
    kdfSalt: string;
    kdfIterations: number;
    createdAt: string;
  }> {
    const rows = this.database.prepare(`
      SELECT id, item_type, ciphertext, iv, kdf_salt, kdf_iterations, created_at
      FROM vault_items WHERE owner_id = ? ORDER BY created_at DESC
    `).all(ownerId) as Array<{
      id: string;
      item_type: "contact" | "note";
      ciphertext: string;
      iv: string;
      kdf_salt: string;
      kdf_iterations: number;
      created_at: string;
    }>;
    return rows.map((row) => ({
      id: row.id,
      itemType: row.item_type,
      ciphertext: row.ciphertext,
      iv: row.iv,
      kdfSalt: row.kdf_salt,
      kdfIterations: row.kdf_iterations,
      createdAt: row.created_at,
    }));
  }

  addAuditEvent(event: {
    actorId: string;
    action: string;
    targetId?: string;
    details?: Record<string, unknown>;
  }): string {
    const id = randomUUID();
    this.database.prepare(`
      INSERT INTO audit_events (id, actor_id, action, target_id, details, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      id,
      event.actorId,
      event.action,
      event.targetId ?? null,
      JSON.stringify(event.details ?? {}),
      new Date().toISOString(),
    );
    return id;
  }

  getAuditEvents(identityId: string): Array<{
    id: string;
    actorId: string;
    action: string;
    targetId?: string;
    details: Record<string, unknown>;
    createdAt: string;
  }> {
    const rows = this.database.prepare(`
      SELECT id, actor_id, action, target_id, details, created_at
      FROM audit_events
      WHERE actor_id = ? OR target_id = ?
      ORDER BY created_at DESC
      LIMIT 100
    `).all(identityId, identityId) as Array<{
      id: string;
      actor_id: string;
      action: string;
      target_id: string | null;
      details: string;
      created_at: string;
    }>;
    return rows.map((row) => ({
      id: row.id,
      actorId: row.actor_id,
      action: row.action,
      targetId: row.target_id ?? undefined,
      details: JSON.parse(row.details) as Record<string, unknown>,
      createdAt: row.created_at,
    }));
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
