/**
 * PrivateAgent
 * Main entry point for OpenClaw Private Computation
 */

import * as os from 'os';
import * as path from 'path';
import { EncryptionManager } from '../core/encryption/encryption-manager';
import { CredentialVaultManager } from '../storage/credential-vault';
import { AuditLogger } from '../core/audit/audit-logger';
import {
  PrivateAgentConfig,
  TaskExecutionOptions,
  TaskResult,
  SecurityLevel
} from '../core/types';

export class PrivateAgent {
  private config: Required<PrivateAgentConfig>;
  private vault: CredentialVaultManager;
  private auditLogger: AuditLogger;
  private actor: string;

  constructor(config: PrivateAgentConfig = {}) {
    // Set defaults
    this.config = {
      securityLevel: config.securityLevel || 'basic',
      encryption: config.encryption || 'aes-256-gcm',
      audit: config.audit !== undefined ? config.audit : false,
      storagePath: config.storagePath || path.join(os.homedir(), '.openclaw'),
      masterKey: config.masterKey || EncryptionManager.generateMasterKey()
    };

    // Initialize components
    this.vault = new CredentialVaultManager(
      this.config.storagePath,
      this.config.masterKey,
      this.config.encryption
    );

    this.auditLogger = new AuditLogger(
      this.config.storagePath,
      this.config.audit
    );

    this.actor = `agent-${process.pid}`;
  }

  /**
   * Execute a task securely
   */
  async executeTask<T>(
    task: () => Promise<T>,
    options: TaskExecutionOptions = {}
  ): Promise<TaskResult<T>> {
    const startTime = Date.now();
    const enableAudit = options.audit !== undefined ? options.audit : this.config.audit;

    let auditId: string | undefined;

    if (enableAudit) {
      auditId = this.auditLogger.log('execute_task', this.actor, {
        metadata: options.metadata
      });
    }

    try {
      // Execute task based on security level
      let result: T;

      switch (this.config.securityLevel) {
        case 'basic':
          result = await this.executeBasic(task, options);
          break;

        case 'standard':
          result = await this.executeStandard(task, options);
          break;

        case 'strict':
          result = await this.executeStrict(task, options);
          break;

        default:
          throw new Error(`Unknown security level: ${this.config.securityLevel}`);
      }

      const executionTime = Date.now() - startTime;

      if (enableAudit && auditId) {
        this.auditLogger.log('execute_task', this.actor, {
          result: 'success',
          metadata: { executionTime, ...options.metadata }
        });
      }

      return {
        status: 'success',
        data: result,
        auditId,
        executionTime
      };

    } catch (error: any) {
      const executionTime = Date.now() - startTime;

      if (enableAudit && auditId) {
        this.auditLogger.log('execute_task', this.actor, {
          result: 'failed',
          error: error.message,
          metadata: { executionTime, ...options.metadata }
        });
      }

      return {
        status: 'failed',
        error: error.message,
        auditId,
        executionTime
      };
    }
  }

  /**
   * Execute in basic mode (isolated process, no special security)
   */
  private async executeBasic<T>(
    task: () => Promise<T>,
    options: TaskExecutionOptions
  ): Promise<T> {
    if (options.timeout) {
      return this.executeWithTimeout(task, options.timeout);
    }
    return await task();
  }

  /**
   * Execute in standard mode (would use TEE in production)
   */
  private async executeStandard<T>(
    task: () => Promise<T>,
    options: TaskExecutionOptions
  ): Promise<T> {
    // TODO: Implement TEE execution
    // For MVP, same as basic mode
    console.warn('Standard mode (TEE) not yet implemented, using basic mode');
    return this.executeBasic(task, options);
  }

  /**
   * Execute in strict mode (would use zk-SNARKs + TEE in production)
   */
  private async executeStrict<T>(
    task: () => Promise<T>,
    options: TaskExecutionOptions
  ): Promise<T> {
    // TODO: Implement zk-SNARKs proof generation
    // For MVP, same as basic mode
    console.warn('Strict mode (zk-SNARKs) not yet implemented, using basic mode');
    return this.executeBasic(task, options);
  }

  /**
   * Execute task with timeout
   */
  private async executeWithTimeout<T>(
    task: () => Promise<T>,
    timeoutMs: number
  ): Promise<T> {
    return Promise.race([
      task(),
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('Task timeout')), timeoutMs)
      )
    ]);
  }

  /**
   * Store a credential securely
   */
  async setSecret(key: string, value: string): Promise<void> {
    if (this.config.audit) {
      this.auditLogger.log('create_credential', this.actor, {
        resource: key,
        result: 'success'
      });
    }

    await this.vault.setCredential(key, value);
  }

  /**
   * Retrieve a credential
   */
  async getSecret(key: string): Promise<string | null> {
    const value = await this.vault.getCredential(key);

    if (this.config.audit) {
      this.auditLogger.log('access_credential', this.actor, {
        resource: key,
        result: value ? 'success' : 'failed'
      });
    }

    return value;
  }

  /**
   * Delete a credential
   */
  async deleteSecret(key: string): Promise<boolean> {
    const result = await this.vault.deleteCredential(key);

    if (this.config.audit) {
      this.auditLogger.log('delete_credential', this.actor, {
        resource: key,
        result: result ? 'success' : 'failed'
      });
    }

    return result;
  }

  /**
   * List all credential keys
   */
  listSecrets(): string[] {
    return this.vault.listCredentials();
  }

  /**
   * Get vault metadata
   */
  getVaultInfo() {
    return this.vault.getMetadata();
  }

  /**
   * Get audit logs
   */
  getAuditLogs(limit?: number) {
    return this.auditLogger.getLogs(limit);
  }

  /**
   * Verify audit log integrity
   */
  verifyAuditIntegrity() {
    return this.auditLogger.verifyIntegrity();
  }

  /**
   * Get audit statistics
   */
  getAuditStatistics() {
    return this.auditLogger.getStatistics();
  }

  /**
   * Get configuration
   */
  getConfig() {
    return {
      ...this.config,
      masterKey: '***' // Hide sensitive data
    };
  }
}
