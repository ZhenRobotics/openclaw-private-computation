# Quick Start Guide - OpenClaw Private Computation

**Get started in 5 minutes** ⚡

---

## 📦 Installation

```bash
npm install openclaw-private-computation
```

---

## 🚀 Your First Private Task

### Step 1: Import and Initialize

```typescript
import { PrivateAgent } from 'openclaw-private-computation';

const agent = new PrivateAgent({
  securityLevel: 'basic',
  audit: true
});
```

### Step 2: Store Secrets

```typescript
// Store API keys securely
await agent.setSecret('OPENAI_API_KEY', 'sk-1234567890');
await agent.setSecret('DATABASE_PASSWORD', 'my-secure-password');

// List stored secrets (returns keys only, not values)
console.log(agent.listSecrets());
// ['OPENAI_API_KEY', 'DATABASE_PASSWORD']
```

### Step 3: Execute a Private Task

```typescript
const result = await agent.executeTask(async () => {
  // Retrieve secret inside the task
  const apiKey = await agent.getSecret('OPENAI_API_KEY');

  // Use it for your sensitive operation
  const response = await fetch('https://api.example.com', {
    headers: { 'Authorization': `Bearer ${apiKey}` }
  });

  return await response.json();
}, {
  audit: true  // Enable audit logging
});

console.log(result);
// {
//   status: 'success',
//   data: {...},
//   auditId: 'uuid-here',
//   executionTime: 123
// }
```

---

## 📝 Common Patterns

### Pattern 1: Secure API Calls

```typescript
const callOpenAI = async (prompt: string) => {
  return await agent.executeTask(async () => {
    const apiKey = await agent.getSecret('OPENAI_API_KEY');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4',
        messages: [{ role: 'user', content: prompt }]
      })
    });

    return await response.json();
  }, {
    audit: true,
    metadata: { provider: 'openai', promptLength: prompt.length }
  });
};
```

### Pattern 2: Database Access

```typescript
const queryDatabase = async (query: string) => {
  return await agent.executeTask(async () => {
    const password = await agent.getSecret('DATABASE_PASSWORD');

    // Connect to database
    const db = await connectDB({
      host: 'localhost',
      user: 'admin',
      password: password
    });

    const result = await db.query(query);
    await db.close();

    return result;
  }, {
    audit: true,
    timeout: 10000,  // 10 second timeout
    metadata: { queryType: 'select' }
  });
};
```

### Pattern 3: Multi-Secret Operations

```typescript
const processPayment = async (amount: number) => {
  return await agent.executeTask(async () => {
    // Retrieve multiple secrets
    const stripeKey = await agent.getSecret('STRIPE_SECRET_KEY');
    const webhookSecret = await agent.getSecret('STRIPE_WEBHOOK_SECRET');

    // Process payment
    const payment = await createPayment({
      amount,
      apiKey: stripeKey,
      webhookSecret
    });

    return payment;
  }, {
    audit: true,
    metadata: { amount, currency: 'USD' }
  });
};
```

---

## 📊 View Audit Logs

```typescript
// Get recent logs
const logs = agent.getAuditLogs(10);

logs.forEach(log => {
  console.log(`[${log.timestamp}] ${log.action} - ${log.result}`);
});

// Verify audit integrity
const integrity = agent.verifyAuditIntegrity();
console.log('Audit valid:', integrity.valid);

// Get statistics
const stats = agent.getAuditStatistics();
console.log('Total operations:', stats.totalLogs);
```

---

## 🔧 Configuration Options

### Security Levels

```typescript
// Basic: Encrypted storage only
const basicAgent = new PrivateAgent({ securityLevel: 'basic' });

// Standard: TEE isolation (coming soon)
const standardAgent = new PrivateAgent({ securityLevel: 'standard' });

// Strict: Zero-knowledge proofs (coming soon)
const strictAgent = new PrivateAgent({ securityLevel: 'strict' });
```

### Custom Storage Path

```typescript
const agent = new PrivateAgent({
  storagePath: './my-secure-storage',
  audit: true
});
```

### Custom Master Key

```typescript
import { EncryptionManager } from 'openclaw-private-computation';

// Generate a secure master key
const masterKey = EncryptionManager.generateMasterKey();

const agent = new PrivateAgent({
  masterKey: masterKey,  // Use your own key
  encryption: 'aes-256-gcm'
});
```

---

## 🎯 Real-World Examples

### Medical AI Agent

```typescript
const agent = new PrivateAgent({ securityLevel: 'basic', audit: true });

await agent.setSecret('MEDICAL_API_KEY', 'your-key');

const diagnosis = await agent.executeTask(async () => {
  const apiKey = await agent.getSecret('MEDICAL_API_KEY');

  return await analyzeMedicalData({
    patientId: 'P123',
    symptoms: ['fever', 'cough'],
    apiKey
  });
}, {
  audit: true,
  metadata: { complianceLevel: 'HIPAA' }
});
```

### Financial Services

```typescript
const transaction = await agent.executeTask(async () => {
  const bankKey = await agent.getSecret('BANK_API_KEY');

  return await processTransaction({
    amount: 1000,
    apiKey: bankKey
  });
}, {
  audit: true,
  timeout: 30000,
  metadata: { complianceLevel: 'PCI-DSS' }
});
```

---

## ❓ Common Questions

### How do I migrate from .env files?

```typescript
// Before (insecure):
const apiKey = process.env.OPENAI_API_KEY;

// After (secure):
await agent.setSecret('OPENAI_API_KEY', process.env.OPENAI_API_KEY!);
const apiKey = await agent.getSecret('OPENAI_API_KEY');
```

### Where are secrets stored?

By default, secrets are stored in `~/.openclaw/credentials.vault` encrypted with AES-256-GCM.

### Can I use this in production?

Yes! The basic security level is production-ready. TEE and zero-knowledge features are coming in future releases.

### Does this work in the browser?

Currently designed for Node.js. Browser support is planned for future releases.

---

## 🚀 Next Steps

1. ✅ Run the basic example: `examples/basic/simple-usage.ts`
2. 📖 Read the full [README](README.md)
3. 🔬 Explore advanced examples: `examples/advanced/`
4. 🤝 Join our community on GitHub

---

## 🆘 Need Help?

- 📚 [Full Documentation](README.md)
- 🐛 [Report Issues](https://github.com/ZhenRobotics/openclaw-private-computation/issues)
- 💬 [Discussions](https://github.com/ZhenRobotics/openclaw-private-computation/discussions)

---

**Happy secure coding!** 🔐✨
