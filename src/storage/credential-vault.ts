/**
 * Credential Vault
 * Secure storage for API keys and sensitive credentials
 */

import * as fs from 'fs';
import * as path from 'path';
import { EncryptionManager } from '../core/encryption/encryption-manager';
import { CredentialVault, EncryptedCredential, EncryptionAlgorithm } from '../core/types';

export class CredentialVaultManager {
  private vaultPath: string;
  private encryptionManager: EncryptionManager;
  private vault: CredentialVault;

  constructor(storagePath: string, masterKey: string, algorithm: EncryptionAlgorithm = 'aes-256-gcm') {
    this.vaultPath = path.join(storagePath, 'credentials.vault');
    this.encryptionManager = new EncryptionManager(masterKey, algorithm);
    this.vault = this.loadVault();
  }

  /**
   * Load vault from disk or create new
   */
  private loadVault(): CredentialVault {
    if (fs.existsSync(this.vaultPath)) {
      try {
        const data = fs.readFileSync(this.vaultPath, 'utf-8');
        const parsed = JSON.parse(data);

        // Convert date strings back to Date objects
        parsed.metadata.createdAt = new Date(parsed.metadata.createdAt);
        parsed.metadata.updatedAt = new Date(parsed.metadata.updatedAt);

        for (const key in parsed.credentials) {
          parsed.credentials[key].createdAt = new Date(parsed.credentials[key].createdAt);
          if (parsed.credentials[key].lastAccessedAt) {
            parsed.credentials[key].lastAccessedAt = new Date(parsed.credentials[key].lastAccessedAt);
          }
        }

        return parsed;
      } catch (error) {
        throw new Error(`Failed to load vault: ${error}`);
      }
    }

    // Create new vault
    return {
      version: '1.0.0',
      credentials: {},
      metadata: {
        createdAt: new Date(),
        updatedAt: new Date(),
        totalCredentials: 0
      }
    };
  }

  /**
   * Save vault to disk
   */
  private saveVault(): void {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.vaultPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      this.vault.metadata.updatedAt = new Date();
      fs.writeFileSync(this.vaultPath, JSON.stringify(this.vault, null, 2), 'utf-8');
    } catch (error) {
      throw new Error(`Failed to save vault: ${error}`);
    }
  }

  /**
   * Store a credential
   */
  async setCredential(key: string, value: string): Promise<void> {
    const encrypted = this.encryptionManager.encrypt(value);
    encrypted.key = key;

    this.vault.credentials[key] = encrypted;
    this.vault.metadata.totalCredentials = Object.keys(this.vault.credentials).length;
    this.saveVault();
  }

  /**
   * Retrieve a credential
   */
  async getCredential(key: string): Promise<string | null> {
    const encrypted = this.vault.credentials[key];

    if (!encrypted) {
      return null;
    }

    // Update last accessed time
    encrypted.lastAccessedAt = new Date();
    this.saveVault();

    return this.encryptionManager.decrypt(encrypted);
  }

  /**
   * Check if credential exists
   */
  hasCredential(key: string): boolean {
    return key in this.vault.credentials;
  }

  /**
   * Delete a credential
   */
  async deleteCredential(key: string): Promise<boolean> {
    if (key in this.vault.credentials) {
      delete this.vault.credentials[key];
      this.vault.metadata.totalCredentials = Object.keys(this.vault.credentials).length;
      this.saveVault();
      return true;
    }
    return false;
  }

  /**
   * List all credential keys (not values)
   */
  listCredentials(): string[] {
    return Object.keys(this.vault.credentials);
  }

  /**
   * Get vault metadata
   */
  getMetadata() {
    return {
      ...this.vault.metadata,
      credentialKeys: this.listCredentials()
    };
  }

  /**
   * Clear all credentials (use with caution!)
   */
  async clearAll(): Promise<void> {
    this.vault.credentials = {};
    this.vault.metadata.totalCredentials = 0;
    this.saveVault();
  }
}
