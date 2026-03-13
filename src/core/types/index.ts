/**
 * OpenClaw Private Computation - Core Type Definitions
 * Zero-Knowledge Execution for Sensitive Agent Tasks
 */

// ==================== Security Levels ====================

/**
 * Security level for private computation
 * - basic: Encrypted storage only
 * - standard: TEE (Trusted Execution Environment) isolation
 * - strict: Zero-knowledge proofs + TEE
 */
export type SecurityLevel = 'basic' | 'standard' | 'strict';

/**
 * Encryption algorithms
 */
export type EncryptionAlgorithm = 'aes-256-gcm' | 'chacha20-poly1305';

/**
 * Proof systems
 */
export type ProofSystem = 'zk-snarks' | 'zk-starks' | 'bulletproofs';

// ==================== Configuration ====================

/**
 * Private Agent configuration
 */
export interface PrivateAgentConfig {
  /**
   * Security level (default: 'basic')
   */
  securityLevel?: SecurityLevel;

  /**
   * Encryption algorithm (default: 'aes-256-gcm')
   */
  encryption?: EncryptionAlgorithm;

  /**
   * Enable audit logging (default: false)
   */
  audit?: boolean;

  /**
   * Storage path for encrypted data (default: './.openclaw')
   */
  storagePath?: string;

  /**
   * Master encryption key (optional, will be generated if not provided)
   */
  masterKey?: string;
}

/**
 * Task execution options
 */
export interface TaskExecutionOptions {
  /**
   * Enable audit logging for this task
   */
  audit?: boolean;

  /**
   * Generate zero-knowledge proof
   */
  proof?: boolean;

  /**
   * Proof system to use
   */
  proofSystem?: ProofSystem;

  /**
   * Timeout in milliseconds
   */
  timeout?: number;

  /**
   * Task metadata
   */
  metadata?: Record<string, any>;
}

// ==================== Execution Results ====================

/**
 * Task execution result
 */
export interface TaskResult<T = any> {
  /**
   * Task execution status
   */
  status: 'success' | 'failed' | 'timeout';

  /**
   * Result data
   */
  data?: T;

  /**
   * Error information
   */
  error?: string;

  /**
   * Zero-knowledge proof (if generated)
   */
  proof?: ZKProof;

  /**
   * Audit log entry ID
   */
  auditId?: string;

  /**
   * Execution time in milliseconds
   */
  executionTime?: number;
}

/**
 * Zero-knowledge proof
 */
export interface ZKProof {
  /**
   * Proof system used
   */
  system: ProofSystem;

  /**
   * Proof data
   */
  proof: any;

  /**
   * Public inputs
   */
  publicInputs: any[];

  /**
   * Verification key
   */
  verificationKey?: any;

  /**
   * Proof generation timestamp
   */
  timestamp: Date;
}

// ==================== Storage ====================

/**
 * Encrypted credential
 */
export interface EncryptedCredential {
  /**
   * Credential key/name
   */
  key: string;

  /**
   * Encrypted value
   */
  encryptedValue: string;

  /**
   * Initialization vector
   */
  iv: string;

  /**
   * Authentication tag (for AEAD ciphers)
   */
  authTag: string;

  /**
   * Encryption algorithm used
   */
  algorithm: EncryptionAlgorithm;

  /**
   * Creation timestamp
   */
  createdAt: Date;

  /**
   * Last accessed timestamp
   */
  lastAccessedAt?: Date;
}

/**
 * Credential vault storage
 */
export interface CredentialVault {
  /**
   * Vault version
   */
  version: string;

  /**
   * Encrypted credentials
   */
  credentials: Record<string, EncryptedCredential>;

  /**
   * Vault metadata
   */
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    totalCredentials: number;
  };
}

// ==================== Audit ====================

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  /**
   * Unique log entry ID
   */
  id: string;

  /**
   * Timestamp
   */
  timestamp: Date;

  /**
   * Action type
   */
  action: 'execute_task' | 'access_credential' | 'create_credential' | 'delete_credential';

  /**
   * User/agent identifier
   */
  actor: string;

  /**
   * Resource being accessed
   */
  resource?: string;

  /**
   * Task execution result
   */
  result?: 'success' | 'failed' | 'timeout';

  /**
   * Error message (if failed)
   */
  error?: string;

  /**
   * Additional metadata
   */
  metadata?: Record<string, any>;

  /**
   * Hash of previous log entry (blockchain-style)
   */
  previousHash?: string;

  /**
   * Hash of this log entry
   */
  hash: string;
}

// ==================== Integrations ====================

/**
 * AI Framework adapter interface
 */
export interface AIFrameworkAdapter {
  /**
   * Framework name
   */
  name: string;

  /**
   * Initialize the adapter
   */
  initialize(config: any): Promise<void>;

  /**
   * Execute a task securely
   */
  executeSecurely<T>(task: () => Promise<T>, options?: TaskExecutionOptions): Promise<TaskResult<T>>;
}

// ==================== Utilities ====================

/**
 * Logger interface
 */
export interface Logger {
  debug(message: string, ...args: any[]): void;
  info(message: string, ...args: any[]): void;
  warn(message: string, ...args: any[]): void;
  error(message: string, ...args: any[]): void;
}

/**
 * Key derivation options
 */
export interface KeyDerivationOptions {
  /**
   * Salt for key derivation
   */
  salt: string;

  /**
   * Number of iterations
   */
  iterations: number;

  /**
   * Key length in bytes
   */
  keyLength: number;

  /**
   * Hash algorithm
   */
  digest: 'sha256' | 'sha512';
}
