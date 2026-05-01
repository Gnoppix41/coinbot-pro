"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CredentialManager = void 0;
const crypto_1 = __importDefault(require("crypto"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
class CredentialManager {
    constructor() {
        this.credentials = new Map();
        this.vaultPath = path_1.default.join(process.cwd(), '.cred_vault');
        this.masterKey = this.loadOrCreateMasterKey();
        this.loadVault();
    }
    static getInstance() {
        if (!CredentialManager.instance) {
            CredentialManager.instance = new CredentialManager();
        }
        return CredentialManager.instance;
    }
    loadOrCreateMasterKey() {
        const keyPath = path_1.default.join(process.cwd(), '.master_key');
        if (fs_1.default.existsSync(keyPath)) {
            return fs_1.default.readFileSync(keyPath);
        }
        else {
            const key = crypto_1.default.randomBytes(32);
            fs_1.default.writeFileSync(keyPath, key);
            fs_1.default.chmodSync(keyPath, 0o600); // only owner read/write
            return key;
        }
    }
    encrypt(text) {
        const iv = crypto_1.default.randomBytes(16);
        const cipher = crypto_1.default.createCipheriv('aes-256-gcm', this.masterKey, iv);
        const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
        const authTag = cipher.getAuthTag();
        return JSON.stringify({
            iv: iv.toString('hex'),
            encrypted: encrypted.toString('hex'),
            authTag: authTag.toString('hex')
        });
    }
    decrypt(encryptedData) {
        const { iv, encrypted, authTag } = JSON.parse(encryptedData);
        const decipher = crypto_1.default.createDecipheriv('aes-256-gcm', this.masterKey, Buffer.from(iv, 'hex'));
        decipher.setAuthTag(Buffer.from(authTag, 'hex'));
        const decrypted = Buffer.concat([decipher.update(Buffer.from(encrypted, 'hex')), decipher.final()]);
        return decrypted.toString('utf8');
    }
    loadVault() {
        if (fs_1.default.existsSync(this.vaultPath)) {
            const data = fs_1.default.readFileSync(this.vaultPath, 'utf8');
            const parsed = JSON.parse(data);
            for (const [key, value] of Object.entries(parsed)) {
                this.credentials.set(key, this.decrypt(value));
            }
        }
    }
    saveVault() {
        const obj = {};
        for (const [key, value] of this.credentials.entries()) {
            obj[key] = this.encrypt(value);
        }
        fs_1.default.writeFileSync(this.vaultPath, JSON.stringify(obj, null, 2));
        fs_1.default.chmodSync(this.vaultPath, 0o600);
    }
    setCredential(key, value) {
        this.credentials.set(key, value);
        this.saveVault();
    }
    getCredential(key) {
        return this.credentials.get(key);
    }
    hasCredential(key) {
        return this.credentials.has(key);
    }
}
exports.CredentialManager = CredentialManager;
