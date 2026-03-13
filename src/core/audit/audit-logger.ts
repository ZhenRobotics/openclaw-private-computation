/**
 * Audit Logger
 * Blockchain-style immutable audit trail
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { AuditLogEntry } from '../types';

export class AuditLogger {
  private logPath: string;
  private logs: AuditLogEntry[] = [];
  private enabled: boolean;

  constructor(storagePath: string, enabled: boolean = true) {
    this.logPath = path.join(storagePath, 'audit.log');
    this.enabled = enabled;

    if (this.enabled) {
      this.loadLogs();
    }
  }

  /**
   * Load existing logs from disk
   */
  private loadLogs(): void {
    if (fs.existsSync(this.logPath)) {
      try {
        const data = fs.readFileSync(this.logPath, 'utf-8');
        const lines = data.trim().split('\n').filter(line => line);

        this.logs = lines.map(line => {
          const parsed = JSON.parse(line);
          parsed.timestamp = new Date(parsed.timestamp);
          return parsed;
        });
      } catch (error) {
        console.error(`Failed to load audit logs: ${error}`);
        this.logs = [];
      }
    }
  }

  /**
   * Append log entry to disk
   */
  private appendLog(entry: AuditLogEntry): void {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.logPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.appendFileSync(this.logPath, JSON.stringify(entry) + '\n', 'utf-8');
    } catch (error) {
      console.error(`Failed to append audit log: ${error}`);
    }
  }

  /**
   * Generate hash for log entry
   */
  private generateHash(entry: Omit<AuditLogEntry, 'hash'>): string {
    const data = JSON.stringify({
      id: entry.id,
      timestamp: entry.timestamp,
      action: entry.action,
      actor: entry.actor,
      resource: entry.resource,
      result: entry.result,
      previousHash: entry.previousHash
    });

    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Log an action
   */
  log(
    action: AuditLogEntry['action'],
    actor: string,
    options: {
      resource?: string;
      result?: 'success' | 'failed' | 'timeout';
      error?: string;
      metadata?: Record<string, any>;
    } = {}
  ): string {
    if (!this.enabled) {
      return '';
    }

    const id = crypto.randomUUID();
    const previousHash = this.logs.length > 0
      ? this.logs[this.logs.length - 1].hash
      : undefined;

    const entry: Omit<AuditLogEntry, 'hash'> = {
      id,
      timestamp: new Date(),
      action,
      actor,
      resource: options.resource,
      result: options.result,
      error: options.error,
      metadata: options.metadata,
      previousHash
    };

    const hash = this.generateHash(entry);
    const completeEntry: AuditLogEntry = { ...entry, hash };

    this.logs.push(completeEntry);
    this.appendLog(completeEntry);

    return id;
  }

  /**
   * Get all logs
   */
  getLogs(limit?: number): AuditLogEntry[] {
    if (limit) {
      return this.logs.slice(-limit);
    }
    return this.logs;
  }

  /**
   * Get logs by action type
   */
  getLogsByAction(action: AuditLogEntry['action']): AuditLogEntry[] {
    return this.logs.filter(log => log.action === action);
  }

  /**
   * Get logs by actor
   */
  getLogsByActor(actor: string): AuditLogEntry[] {
    return this.logs.filter(log => log.actor === actor);
  }

  /**
   * Verify integrity of audit chain
   */
  verifyIntegrity(): { valid: boolean; invalidIndex?: number; reason?: string } {
    for (let i = 1; i < this.logs.length; i++) {
      const current = this.logs[i];
      const previous = this.logs[i - 1];

      // Check if previousHash matches
      if (current.previousHash !== previous.hash) {
        return {
          valid: false,
          invalidIndex: i,
          reason: 'Previous hash mismatch'
        };
      }

      // Verify current hash
      const { hash, ...entryWithoutHash } = current;
      const recalculatedHash = this.generateHash(entryWithoutHash);

      if (hash !== recalculatedHash) {
        return {
          valid: false,
          invalidIndex: i,
          reason: 'Hash verification failed'
        };
      }
    }

    return { valid: true };
  }

  /**
   * Get audit statistics
   */
  getStatistics() {
    const stats = {
      totalLogs: this.logs.length,
      byAction: {} as Record<string, number>,
      byResult: {} as Record<string, number>,
      firstLog: this.logs[0]?.timestamp,
      lastLog: this.logs[this.logs.length - 1]?.timestamp
    };

    this.logs.forEach(log => {
      stats.byAction[log.action] = (stats.byAction[log.action] || 0) + 1;
      if (log.result) {
        stats.byResult[log.result] = (stats.byResult[log.result] || 0) + 1;
      }
    });

    return stats;
  }
}
