/**
 * Example: Basic Usage of OpenClaw Private Computation
 */

import { PrivateAgent } from '../../src/sdk';

async function main() {
  console.log('🔐 OpenClaw Private Computation - Basic Example\n');

  // Create a private agent with basic security
  const agent = new PrivateAgent({
    securityLevel: 'basic',
    audit: true
  });

  console.log('✅ Agent initialized with config:', agent.getConfig());
  console.log('');

  // Example 1: Store and retrieve secrets
  console.log('📝 Example 1: Secure Credential Storage\n');

  await agent.setSecret('OPENAI_API_KEY', 'sk-1234567890abcdef');
  await agent.setSecret('DATABASE_PASSWORD', 'super-secret-password');

  console.log('Stored credentials:', agent.listSecrets());

  const apiKey = await agent.getSecret('OPENAI_API_KEY');
  console.log('Retrieved API key:', apiKey);
  console.log('');

  // Example 2: Execute a sensitive task
  console.log('🚀 Example 2: Secure Task Execution\n');

  const result = await agent.executeTask(async () => {
    // Simulate calling an API with sensitive data
    const apiKey = await agent.getSecret('OPENAI_API_KEY');

    if (!apiKey) {
      throw new Error('API key not found');
    }

    // Simulate API call
    console.log('  → Calling API with key:', apiKey.substring(0, 10) + '...');

    return {
      message: 'Task completed successfully',
      timestamp: new Date()
    };
  }, {
    audit: true,
    metadata: { taskType: 'api_call' }
  });

  console.log('Task result:', result);
  console.log('');

  // Example 3: Audit logs
  console.log('📊 Example 3: Audit Trail\n');

  const logs = agent.getAuditLogs(5);
  console.log('Recent audit logs:');
  logs.forEach(log => {
    console.log(`  [${log.timestamp.toISOString()}] ${log.action} by ${log.actor} - ${log.result || 'pending'}`);
  });
  console.log('');

  // Example 4: Verify integrity
  console.log('🔍 Example 4: Verify Audit Integrity\n');

  const integrity = agent.verifyAuditIntegrity();
  console.log('Audit integrity:', integrity);
  console.log('');

  // Example 5: Statistics
  console.log('📈 Example 5: Audit Statistics\n');

  const stats = agent.getAuditStatistics();
  console.log('Statistics:', stats);
  console.log('');

  // Cleanup
  console.log('🧹 Cleanup\n');
  await agent.deleteSecret('OPENAI_API_KEY');
  await agent.deleteSecret('DATABASE_PASSWORD');
  console.log('Remaining secrets:', agent.listSecrets());

  console.log('\n✨ Example completed!');
}

main().catch(console.error);
