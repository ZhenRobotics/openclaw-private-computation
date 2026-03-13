/**
 * Example: AI Agent Integration with Private Computation
 * Demonstrates how to use OpenClaw with AI agents for sensitive tasks
 */

import { PrivateAgent } from '../../src/sdk';

// Simulated AI agent task that processes sensitive data
class AIAgentTask {
  private agent: PrivateAgent;

  constructor(agent: PrivateAgent) {
    this.agent = agent;
  }

  /**
   * Example: Process user's medical data privately
   */
  async processMedicalData(patientId: string, symptoms: string[]) {
    return await this.agent.executeTask(async () => {
      console.log('  → Processing medical data for patient:', patientId);

      // Retrieve API key securely
      const apiKey = await this.agent.getSecret('MEDICAL_API_KEY');
      if (!apiKey) {
        throw new Error('Medical API key not configured');
      }

      // Simulate HIPAA-compliant API call
      const diagnosis = {
        patientId,
        symptoms,
        analysis: 'Based on symptoms, recommend consultation',
        timestamp: new Date(),
        complianceLevel: 'HIPAA'
      };

      return diagnosis;
    }, {
      audit: true,
      metadata: {
        taskType: 'medical_analysis',
        patientId: `***${patientId.slice(-4)}`, // Redacted in logs
        complianceRequired: 'HIPAA'
      }
    });
  }

  /**
   * Example: Handle financial transaction privately
   */
  async processFinancialTransaction(userId: string, amount: number) {
    return await this.agent.executeTask(async () => {
      console.log('  → Processing financial transaction');

      // Retrieve banking credentials securely
      const bankApiKey = await this.agent.getSecret('BANK_API_KEY');
      const bankSecret = await this.agent.getSecret('BANK_SECRET');

      if (!bankApiKey || !bankSecret) {
        throw new Error('Banking credentials not configured');
      }

      // Simulate PCI-DSS compliant transaction
      const transaction = {
        userId,
        amount,
        status: 'completed',
        transactionId: `TXN-${Date.now()}`,
        timestamp: new Date()
      };

      return transaction;
    }, {
      audit: true,
      timeout: 30000, // 30 second timeout
      metadata: {
        taskType: 'financial_transaction',
        amount,
        complianceRequired: 'PCI-DSS'
      }
    });
  }

  /**
   * Example: Generate AI response with private context
   */
  async generateAIResponse(userQuery: string, privateContext: any) {
    return await this.agent.executeTask(async () => {
      console.log('  → Generating AI response with private context');

      // Retrieve LLM API key
      const llmApiKey = await this.agent.getSecret('LLM_API_KEY');
      if (!llmApiKey) {
        throw new Error('LLM API key not configured');
      }

      // Simulate AI generation with private data
      // (privateContext never leaves the secure environment)
      const response = {
        query: userQuery,
        answer: `Response generated using private context`,
        contextUsed: Object.keys(privateContext).length,
        timestamp: new Date()
      };

      return response;
    }, {
      audit: true,
      metadata: {
        taskType: 'ai_generation',
        queryLength: userQuery.length
      }
    });
  }
}

async function main() {
  console.log('🤖 AI Agent Integration Example\n');

  // Initialize private agent with strict security
  const agent = new PrivateAgent({
    securityLevel: 'basic', // Will use 'strict' in production
    audit: true,
    encryption: 'aes-256-gcm'
  });

  // Configure credentials
  console.log('📝 Configuring sensitive credentials...\n');

  await agent.setSecret('MEDICAL_API_KEY', 'medical-api-key-12345');
  await agent.setSecret('BANK_API_KEY', 'bank-api-key-67890');
  await agent.setSecret('BANK_SECRET', 'bank-secret-abcdef');
  await agent.setSecret('LLM_API_KEY', 'llm-api-key-xyz');

  // Create AI agent task handler
  const aiAgent = new AIAgentTask(agent);

  console.log('🏥 Scenario 1: Medical Data Analysis (HIPAA Compliance)\n');

  const medicalResult = await aiAgent.processMedicalData(
    'PATIENT-123456',
    ['fever', 'cough', 'fatigue']
  );

  console.log('Medical analysis result:', medicalResult);
  console.log('');

  console.log('💳 Scenario 2: Financial Transaction (PCI-DSS Compliance)\n');

  const financialResult = await aiAgent.processFinancialTransaction(
    'USER-789',
    1500.00
  );

  console.log('Transaction result:', financialResult);
  console.log('');

  console.log('🤖 Scenario 3: AI Generation with Private Context\n');

  const privateContext = {
    userPreferences: { theme: 'dark', language: 'en' },
    previousInteractions: 42,
    sensitiveData: 'redacted'
  };

  const aiResult = await aiAgent.generateAIResponse(
    'What can you tell me about my account?',
    privateContext
  );

  console.log('AI response:', aiResult);
  console.log('');

  console.log('📊 Audit Report\n');

  const stats = agent.getAuditStatistics();
  console.log('Total operations:', stats.totalLogs);
  console.log('By action:', stats.byAction);
  console.log('By result:', stats.byResult);
  console.log('');

  console.log('🔍 Verify Audit Integrity\n');

  const integrity = agent.verifyAuditIntegrity();
  console.log('Audit chain integrity:', integrity.valid ? '✅ Valid' : '❌ Invalid');
  console.log('');

  console.log('📋 Recent Audit Logs\n');

  const logs = agent.getAuditLogs(10);
  logs.forEach((log, i) => {
    console.log(`${i + 1}. [${log.action}] ${log.result || 'pending'} - ${log.metadata?.taskType || 'N/A'}`);
  });

  console.log('\n✨ All scenarios completed successfully!');
  console.log('💡 All sensitive data was processed securely with full audit trail.\n');
}

main().catch(console.error);
