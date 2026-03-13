# 隐私计算快速上手指南

> 5 分钟开始你的第一个零知识证明

---

## 方案选择流程图

```
开始
  │
  ├─ 需要在加密数据上计算？
  │   └─ 是 → 使用【同态加密 FHE】
  │   └─ 否 ↓
  │
  ├─ 需要证明计算正确性？
  │   └─ 是 → 使用【零知识证明 zk-SNARKs】
  │   └─ 否 ↓
  │
  ├─ 需要多方协作计算？
  │   └─ 是 → 使用【安全多方计算 MPC】
  │   └─ 否 ↓
  │
  ├─ 需要隔离运行环境？
  │   └─ 是 → 使用【可信执行环境 TEE】
  │   └─ 否 ↓
  │
  └─ 仅需要统计隐私？
      └─ 是 → 使用【差分隐私】
```

---

## 场景 1: 零知识证明 (zk-SNARKs)

### 适用场景
- ✅ 证明 API Key 合法性但不泄露 Key
- ✅ 证明数据满足条件但不泄露数据
- ✅ 身份验证、投票、拍卖

### 5 分钟快速开始

#### 步骤 1: 安装工具

```bash
# 安装 Node.js 库
npm install snarkjs

# 下载 circom 编译器 (Linux)
curl -o circom https://github.com/iden3/circom/releases/download/v2.1.6/circom-linux-amd64
chmod +x circom
sudo mv circom /usr/local/bin/

# 验证安装
circom --version
```

#### 步骤 2: 创建第一个电路

```bash
mkdir my-first-zk-proof
cd my-first-zk-proof
```

创建文件 `circuit.circom`:
```circom
pragma circom 2.0.0;

// 证明你知道一个数的平方根，但不泄露这个数
template SquareRoot() {
    signal input secret;      // 私有输入 (秘密)
    signal output square;     // 公开输出 (平方)

    square <== secret * secret;
}

component main = SquareRoot();
```

#### 步骤 3: 编译电路

```bash
# 编译电路
circom circuit.circom --r1cs --wasm --sym

# 下载 Powers of Tau (预计算参数)
wget https://hermez.s3-eu-west-1.amazonaws.com/powersOfTau28_hez_final_12.ptau

# 生成 zkey
snarkjs groth16 setup circuit.r1cs powersOfTau28_hez_final_12.ptau circuit_0000.zkey

# 贡献随机性
snarkjs zkey contribute circuit_0000.zkey circuit_final.zkey --name="First contribution" -v

# 导出验证密钥
snarkjs zkey export verificationkey circuit_final.zkey verification_key.json
```

#### 步骤 4: 生成和验证证明

创建 `prove.js`:
```javascript
const snarkjs = require('snarkjs');
const fs = require('fs');

async function run() {
    // 1. 准备输入 (secret = 5)
    const input = {
        secret: 5
    };

    // 2. 生成证明
    const { proof, publicSignals } = await snarkjs.groth16.fullProve(
        input,
        "circuit_js/circuit.wasm",
        "circuit_final.zkey"
    );

    console.log("Proof generated!");
    console.log("Public output (square):", publicSignals[0]); // 25

    // 3. 验证证明
    const vKey = JSON.parse(fs.readFileSync("verification_key.json"));
    const res = await snarkjs.groth16.verify(vKey, publicSignals, proof);

    console.log("Proof valid:", res); // true

    // 保存证明
    fs.writeFileSync(
        "proof.json",
        JSON.stringify({ proof, publicSignals }, null, 2)
    );
}

run().then(() => process.exit(0));
```

运行:
```bash
node prove.js
```

输出:
```
Proof generated!
Public output (square): 25
Proof valid: true
```

### 实际应用: API Key 认证

**问题**: 证明你拥有有效的 API Key，但不发送 Key 本身

**解决方案**:

`api_auth.circom`:
```circom
pragma circom 2.0.0;

include "node_modules/circomlib/circuits/poseidon.circom";

template APIKeyVerifier() {
    signal input apiKey;           // 私有: API Key
    signal input timestamp;        // 公开: 时间戳
    signal output authHash;        // 公开: 认证哈希

    component hasher = Poseidon(2);
    hasher.inputs[0] <== apiKey;
    hasher.inputs[1] <== timestamp;

    authHash <== hasher.out;
}

component main {public [timestamp]} = APIKeyVerifier();
```

`agent.ts`:
```typescript
import * as snarkjs from 'snarkjs';

class PrivateAPIAgent {
    private apiKey: string;

    constructor(apiKey: string) {
        this.apiKey = apiKey;
    }

    async callAPI(endpoint: string, data: any): Promise<any> {
        const timestamp = Date.now();

        // 生成证明
        const input = {
            apiKey: this.hashAPIKey(this.apiKey),
            timestamp: timestamp
        };

        const { proof, publicSignals } = await snarkjs.groth16.fullProve(
            input,
            "circuits/api_auth.wasm",
            "circuits/api_auth.zkey"
        );

        // 发送请求 (不发送 API Key)
        return fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-ZK-Proof': JSON.stringify(proof),
                'X-Auth-Hash': publicSignals[0],
                'X-Timestamp': timestamp.toString()
            },
            body: JSON.stringify(data)
        });
    }

    private hashAPIKey(key: string): bigint {
        // 实现哈希逻辑
        return BigInt('0x' + Buffer.from(key).toString('hex'));
    }
}
```

**服务端验证**:
```typescript
app.post('/api/protected', async (req, res) => {
    const proof = JSON.parse(req.headers['x-zk-proof']);
    const authHash = req.headers['x-auth-hash'];
    const timestamp = parseInt(req.headers['x-timestamp']);

    // 验证证明
    const vKey = await loadVerificationKey();
    const isValid = await snarkjs.groth16.verify(
        vKey,
        [authHash, timestamp],
        proof
    );

    if (!isValid) {
        return res.status(401).json({ error: 'Invalid proof' });
    }

    // 检查 authHash 是否对应已知用户
    const user = await findUserByAuthHash(authHash);
    if (!user) {
        return res.status(403).json({ error: 'Unknown user' });
    }

    // 处理请求
    res.json({ message: 'Success', data: processData(req.body) });
});
```

---

## 场景 2: 同态加密 (FHE)

### 适用场景
- ✅ 在加密数据上执行计算
- ✅ 隐私数据分析
- ✅ 医疗、金融等高敏感场景

### 5 分钟快速开始

#### 步骤 1: 安装

```bash
npm install node-seal
```

#### 步骤 2: 基本示例

`fhe-demo.js`:
```javascript
const SEAL = require('node-seal');

async function demo() {
    // 1. 初始化 SEAL
    const seal = await SEAL();

    // 2. 设置加密参数 (BFV 方案 - 整数运算)
    const schemeType = seal.SchemeType.bfv;
    const securityLevel = seal.SecurityLevel.tc128;
    const polyModulusDegree = 4096;
    const bitSizes = [36, 36, 37];

    const parms = seal.EncryptionParameters(schemeType);
    parms.setPolyModulusDegree(polyModulusDegree);
    parms.setCoeffModulus(
        seal.CoeffModulus.BFVDefault(polyModulusDegree)
    );
    parms.setPlainModulus(
        seal.PlainModulus.Batching(polyModulusDegree, 20)
    );

    // 3. 创建上下文
    const context = seal.Context(parms, true, securityLevel);

    // 4. 生成密钥
    const keyGenerator = seal.KeyGenerator(context);
    const publicKey = keyGenerator.createPublicKey();
    const secretKey = keyGenerator.secretKey();

    // 5. 创建工具
    const encryptor = seal.Encryptor(context, publicKey);
    const decryptor = seal.Decryptor(context, secretKey);
    const evaluator = seal.Evaluator(context);
    const encoder = seal.BatchEncoder(context);

    // 6. 加密数据
    const data1 = Int32Array.from([1, 2, 3, 4]);
    const data2 = Int32Array.from([4, 3, 2, 1]);

    const plain1 = encoder.encode(data1);
    const plain2 = encoder.encode(data2);

    const cipher1 = encryptor.encrypt(plain1);
    const cipher2 = encryptor.encrypt(plain2);

    console.log('Data encrypted!');

    // 7. 在密文上计算 (加法)
    const cipherResult = seal.CipherText();
    evaluator.add(cipher1, cipher2, cipherResult);

    console.log('Computed on encrypted data!');

    // 8. 解密结果
    const plainResult = decryptor.decrypt(cipherResult);
    const result = encoder.decode(plainResult);

    console.log('Original data1:', Array.from(data1));
    console.log('Original data2:', Array.from(data2));
    console.log('Encrypted sum:', Array.from(result));
    // 输出: [5, 5, 5, 5]
}

demo();
```

运行:
```bash
node fhe-demo.js
```

### 实际应用: 隐私数据分析

**问题**: 分析用户数据但不泄露个人隐私

`privacy-analytics.ts`:
```typescript
import SEAL from 'node-seal';

class PrivacyAnalytics {
    private seal: any;
    private context: any;
    private publicKey: any;
    private secretKey: any;

    async initialize() {
        this.seal = await SEAL();

        // 配置 CKKS (适合浮点数)
        const schemeType = this.seal.SchemeType.ckks;
        const polyModulusDegree = 8192;
        const bitSizes = [60, 40, 40, 60];

        const parms = this.seal.EncryptionParameters(schemeType);
        parms.setPolyModulusDegree(polyModulusDegree);
        parms.setCoeffModulus(
            this.seal.CoeffModulus.Create(
                polyModulusDegree,
                Int32Array.from(bitSizes)
            )
        );

        this.context = this.seal.Context(parms, true, this.seal.SecurityLevel.tc128);

        const keyGen = this.seal.KeyGenerator(this.context);
        this.publicKey = keyGen.createPublicKey();
        this.secretKey = keyGen.secretKey();
    }

    // 用户加密自己的数据
    async encryptUserData(userData: number[]): Promise<CipherText> {
        const encryptor = this.seal.Encryptor(this.context, this.publicKey);
        const encoder = this.seal.CKKSEncoder(this.context);

        const plainData = encoder.encode(Float64Array.from(userData), Math.pow(2, 40));
        return encryptor.encrypt(plainData);
    }

    // 在服务器上计算平均值 (无法看到原始数据)
    async computeAverageEncrypted(encryptedData: CipherText[]): Promise<CipherText> {
        const evaluator = this.seal.Evaluator(this.context);
        const encoder = this.seal.CKKSEncoder(this.context);

        // 求和
        let sum = encryptedData[0];
        for (let i = 1; i < encryptedData.length; i++) {
            const temp = this.seal.CipherText();
            evaluator.add(sum, encryptedData[i], temp);
            sum = temp;
        }

        // 除以个数 (数乘)
        const count = 1.0 / encryptedData.length;
        const plainCount = encoder.encode(Float64Array.from([count]), Math.pow(2, 40));

        const average = this.seal.CipherText();
        evaluator.multiplyPlain(sum, plainCount, average);

        return average;
    }

    // 解密结果
    async decryptResult(encrypted: CipherText): Promise<number[]> {
        const decryptor = this.seal.Decryptor(this.context, this.secretKey);
        const encoder = this.seal.CKKSEncoder(this.context);

        const plainResult = decryptor.decrypt(encrypted);
        return Array.from(encoder.decode(plainResult));
    }
}

// 使用示例
async function main() {
    const analytics = new PrivacyAnalytics();
    await analytics.initialize();

    // 三个用户的敏感数据 (如收入)
    const user1Data = [50000];
    const user2Data = [60000];
    const user3Data = [70000];

    // 用户各自加密数据
    const enc1 = await analytics.encryptUserData(user1Data);
    const enc2 = await analytics.encryptUserData(user2Data);
    const enc3 = await analytics.encryptUserData(user3Data);

    // 服务器计算平均值 (无法看到个人数据)
    const encAverage = await analytics.computeAverageEncrypted([enc1, enc2, enc3]);

    // 解密结果
    const average = await analytics.decryptResult(encAverage);
    console.log('Average income:', average[0]); // 60000
}

main();
```

---

## 场景 3: 可信执行环境 (TEE)

### 适用场景
- ✅ 隔离运行敏感代码
- ✅ 保护 API Keys 和密钥
- ✅ 高性能隐私计算

### AWS Nitro Enclaves 快速开始

#### 步骤 1: 创建 Enclave 应用

`enclave-app/index.js`:
```javascript
const { createServer } = require('net');
const vsock = require('vsock');

// 在 Enclave 内运行的服务
const server = vsock.createServer((socket) => {
    console.log('Client connected');

    socket.on('data', (data) => {
        const request = JSON.parse(data.toString());

        // 处理敏感数据 (在隔离环境中)
        const result = processSecurely(request);

        socket.write(JSON.stringify(result));
    });
});

server.listen(5000);
console.log('Enclave server listening on port 5000');

function processSecurely(request) {
    // 这里可以安全地使用 API Keys
    const apiKey = process.env.SECRET_API_KEY;

    // 执行敏感计算
    return {
        status: 'success',
        data: `Processed with key: ${apiKey.substring(0, 4)}...`
    };
}
```

#### 步骤 2: 构建 Enclave 镜像

`Dockerfile`:
```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

CMD ["node", "index.js"]
```

```bash
# 构建 Docker 镜像
docker build -t enclave-app .

# 转换为 Enclave 镜像
nitro-cli build-enclave --docker-uri enclave-app:latest --output-file enclave.eif
```

#### 步骤 3: 运行 Enclave

```bash
# 启动 Enclave
nitro-cli run-enclave --eif-path enclave.eif --memory 512 --cpu-count 2
```

#### 步骤 4: 父实例通信

`parent-app.js`:
```javascript
const vsock = require('vsock');

async function callEnclave(data) {
    return new Promise((resolve, reject) => {
        const socket = vsock.connect({ port: 5000 });

        socket.on('connect', () => {
            socket.write(JSON.stringify(data));
        });

        socket.on('data', (response) => {
            resolve(JSON.parse(response.toString()));
            socket.end();
        });

        socket.on('error', reject);
    });
}

// 使用
callEnclave({ action: 'process', data: 'sensitive' })
    .then(result => console.log(result));
```

---

## 技术选型快速参考

| 需求 | 推荐技术 | 实现难度 | 性能 |
|------|---------|---------|------|
| 证明 API Key 有效性 | zk-SNARKs | ⭐⭐⭐ | ⭐⭐⭐⭐ |
| 加密数据计算 | FHE (CKKS) | ⭐⭐⭐⭐ | ⭐⭐ |
| 隔离敏感代码 | TEE (Nitro) | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| 多方数据聚合 | Paillier | ⭐⭐ | ⭐⭐⭐⭐ |
| 隐私统计分析 | 差分隐私 | ⭐ | ⭐⭐⭐⭐⭐ |

---

## 常见问题

### Q1: zk-SNARKs vs 同态加密，如何选择？

**使用 zk-SNARKs**:
- 需要证明计算正确性
- 不需要在加密数据上计算
- 重视验证速度

**使用同态加密**:
- 计算方不能看到数据
- 需要在密文上执行复杂计算
- 可接受性能开销

### Q2: 性能开销有多大？

| 技术 | 开销倍数 | 适用场景 |
|------|---------|---------|
| zk-SNARKs | 5-10x | 低频验证 |
| FHE | 100-1000x | 批处理 |
| TEE | 1.1-1.5x | 实时应用 |
| Paillier | 10-50x | 低频聚合 |

### Q3: 需要什么硬件？

- **zk-SNARKs**: 普通 CPU (推荐 4+ 核心)
- **FHE**: 普通 CPU (推荐 8+ 核心, 16GB+ 内存)
- **TEE**:
  - Intel SGX: 特定 CPU (Ice Lake 或更新)
  - AWS Nitro: EC2 实例 (无特殊要求)
  - ARM TrustZone: ARM 设备

### Q4: 生产环境建议？

**推荐组合**: zk-SNARKs + TEE
- TEE 提供运行时隔离 (高性能)
- zk-SNARKs 提供可验证性 (高信任)
- 双重保障

---

## 下一步

1. **选择一个场景** (API 认证 / 数据加密 / 环境隔离)
2. **运行快速开始代码**
3. **阅读详细文档**: `PRIVATE_COMPUTATION_RESEARCH.md`
4. **加入社区讨论**: https://github.com/openclaw/discussions

---

**快速链接**:
- [完整技术调研](./PRIVATE_COMPUTATION_RESEARCH.md)
- [snarkjs 文档](https://github.com/iden3/snarkjs)
- [node-seal 文档](https://github.com/s0l0ist/node-seal)
- [AWS Nitro Enclaves](https://aws.amazon.com/ec2/nitro/nitro-enclaves/)
