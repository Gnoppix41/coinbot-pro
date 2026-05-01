import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export class CredentialManager {
  private static instance: CredentialManager;
  private masterKey: Buffer;
  private vaultPath: string;
  private credentials: Map<string, string> = new Map();

  private constructor() {
    this.vaultPath = path.join(process.cwd(), '.cred_vault');
    this.masterKey = this.loadOrCreateMasterKey();
    this.loadVault();
  }

  static getInstance(): CredentialManager {
    if (!CredentialManager.instance) {
      CredentialManager.instance = new CredentialManager();
    }
    return CredentialManager.instance;
  }

  private loadOrCreateMasterKey(): Buffer {
    const keyPath = path.join(process.cwd(), '.master_key');
    if (fs.existsSync(keyPath)) {
      return fs.readFileSync(keyPath);
    } else {
      const key = crypto.randomBytes(32);
      fs.writeFileSync(keyPath, key);
      fs.chmodSync(keyPath, 0o600); // only owner read/write
      return key;
    }
  }

  private encrypt(text: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.masterKey, iv);
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return JSON.stringify({
      iv: iv.toString('hex'),
      encrypted: encrypted.toString('hex'),
      authTag: authTag.toString('hex')
    });
  }

  private decrypt(encryptedData: string): string {
    const { iv, encrypted, authTag } = JSON.parse(encryptedData);
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.masterKey, Buffer.from(iv, 'hex'));
    decipher.setAuthTag(Buffer.from(authTag, 'hex'));
    const decrypted = Buffer.concat([decipher.update(Buffer.from(encrypted, 'hex')), decipher.final()]);
    return decrypted.toString('utf8');
  }

  private loadVault() {
    if (fs.existsSync(this.vaultPath)) {
      const data = fs.readFileSync(this.vaultPath, 'utf8');
      const parsed = JSON.parse(data);
      for (const [key, value] of Object.entries(parsed)) {
        this.credentials.set(key, this.decrypt(value as string));
      }
    }
  }

  private saveVault() {
    const obj: Record<string, string> = {};
    for (const [key, value] of this.credentials.entries()) {
      obj[key] = this.encrypt(value);
    }
    fs.writeFileSync(this.vaultPath, JSON.stringify(obj, null, 2));
    fs.chmodSync(this.vaultPath, 0o600);
  }

  setCredential(key: string, value: string) {
    this.credentials.set(key, value);
    this.saveVault();
  }

  getCredential(key: string): string | undefined {
    return this.credentials.get(key);
  }

  hasCredential(key: string): boolean {
    return this.credentials.has(key);
  }
}