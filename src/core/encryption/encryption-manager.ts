/**
 * Encryption Manager
 * Handles symmetric encryption for credential storage
 */

import * as crypto from 'crypto';
import { EncryptionAlgorithm, EncryptedCredential } from '../types';

export class EncryptionManager {
  private algorithm: EncryptionAlgorithm;
  private masterKey: Buffer;

  constructor(masterKey: string, algorithm: EncryptionAlgorithm = 'aes-256-gcm') {
    this.algorithm = algorithm;
    this.masterKey = this.deriveMasterKey(masterKey);
  }

  /**
   * Derive a 256-bit key from password using PBKDF2
   */
  private deriveMasterKey(password: string): Buffer {
    const salt = crypto.createHash('sha256').update('openclaw-salt').digest();
    return crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
  }

  /**
   * Encrypt data
   */
  encrypt(plaintext: string): EncryptedCredential {
    const iv = crypto.randomBytes(16);

    let encryptedValue: string;
    let authTag: string;

    if (this.algorithm === 'aes-256-gcm') {
      const cipher = crypto.createCipheriv('aes-256-gcm', this.masterKey, iv);
      encryptedValue = Buffer.concat([
        cipher.update(plaintext, 'utf8'),
        cipher.final()
      ]).toString('base64');
      authTag = cipher.getAuthTag().toString('base64');
    } else if (this.algorithm === 'chacha20-poly1305') {
      const cipher = crypto.createCipheriv('chacha20-poly1305', this.masterKey, iv);
      encryptedValue = Buffer.concat([
        cipher.update(plaintext, 'utf8'),
        cipher.final()
      ]).toString('base64');
      authTag = cipher.getAuthTag().toString('base64');
    } else {
      throw new Error(`Unsupported algorithm: ${this.algorithm}`);
    }

    return {
      key: '', // Will be set by caller
      encryptedValue,
      iv: iv.toString('base64'),
      authTag,
      algorithm: this.algorithm,
      createdAt: new Date()
    };
  }

  /**
   * Decrypt data
   */
  decrypt(encrypted: EncryptedCredential): string {
    const iv = Buffer.from(encrypted.iv, 'base64');
    const authTag = Buffer.from(encrypted.authTag, 'base64');
    const encryptedData = Buffer.from(encrypted.encryptedValue, 'base64');

    let decipher: crypto.DecipherGCM | crypto.DecipherCCM;

    if (encrypted.algorithm === 'aes-256-gcm') {
      decipher = crypto.createDecipheriv('aes-256-gcm', this.masterKey, iv) as crypto.DecipherGCM;
    } else if (encrypted.algorithm === 'chacha20-poly1305') {
      decipher = crypto.createDecipheriv('chacha20-poly1305', this.masterKey, iv) as crypto.DecipherGCM;
    } else {
      throw new Error(`Unsupported algorithm: ${encrypted.algorithm}`);
    }

    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encryptedData),
      decipher.final()
    ]);

    return decrypted.toString('utf8');
  }

  /**
   * Generate a random master key
   */
  static generateMasterKey(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Hash data using SHA-256
   */
  static hash(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }
}
