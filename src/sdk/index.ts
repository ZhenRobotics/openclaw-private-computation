/**
 * OpenClaw Private Computation
 * Zero-Knowledge Execution for Sensitive Agent Tasks
 *
 * @packageDocumentation
 */

// Main exports
export { PrivateAgent } from './private-agent';

// Core types
export type {
  SecurityLevel,
  EncryptionAlgorithm,
  ProofSystem,
  PrivateAgentConfig,
  TaskExecutionOptions,
  TaskResult,
  ZKProof,
  EncryptedCredential,
  CredentialVault,
  AuditLogEntry,
  Logger
} from '../core/types';

// Utilities
export { EncryptionManager } from '../core/encryption/encryption-manager';
export { CredentialVaultManager } from '../storage/credential-vault';
export { AuditLogger } from '../core/audit/audit-logger';

// Version
export const VERSION = '0.1.0';
