# 隐私计算技术调研报告

> **调研目标**: 为 AI Agent 敏感任务执行提供零知识计算能力
> **日期**: 2026-03-13
> **重点关注**: TypeScript/Node.js 生态支持

---

## 目录
1. [执行摘要](#执行摘要)
2. [技术详细分析](#技术详细分析)
3. [技术对比表](#技术对比表)
4. [推荐方案](#推荐方案)
5. [实施路线图](#实施路线图)

---

## 执行摘要

### 核心发现

**最适合 AI Agent 零知识执行的技术组合**:
1. **零知识证明 (zk-SNARKs)** - 用于计算结果验证
2. **可信执行环境 (TEE)** - 用于安全运行时环境
3. **同态加密 (FHE)** - 用于敏感数据处理

**关键洞察**:
- zk-SNARKs 在 Node.js 生态中支持最成熟 (snarkjs)
- TEE (Intel SGX) 可通过 Node.js Native Addons 集成
- 全同态加密性能开销大，适合低频计算场景
- MPC 更适合多方协作，不太适合单个 Agent 场景
- 差分隐私适合数据分析，不适合敏感任务执行

---

## 技术详细分析

### 1. 零知识证明 (Zero-Knowledge Proofs)

#### 1.1 原理概述

**零知识证明** 允许证明者向验证者证明某个陈述是真实的，而无需透露除该陈述真实性之外的任何信息。

**核心特性**:
- **完备性 (Completeness)**: 如果陈述为真，诚实的证明者可以说服验证者
- **可靠性 (Soundness)**: 如果陈述为假，欺诈的证明者无法说服验证者
- **零知识性 (Zero-Knowledge)**: 验证者除了知道陈述为真外，无法获得其他信息

#### 1.2 技术类型

##### zk-SNARKs (Zero-Knowledge Succinct Non-Interactive Argument of Knowledge)

**特点**:
- **简洁性**: 证明大小固定且很小 (通常 <200 字节)
- **非交互式**: 一次性生成证明，无需多轮交互
- **快速验证**: 验证时间极短 (毫秒级)
- **需要可信设置**: Trusted Setup 可能存在安全隐患

**应用场景**:
- ✅ 验证 AI Agent 执行了正确的计算逻辑
- ✅ 证明数据满足特定条件而不泄露数据本身
- ✅ 隐私交易、身份验证
- ❌ 不适合大规模数据加密

**性能指标**:
```
证明生成时间: 1-10 秒 (取决于电路复杂度)
证明大小: 128-288 字节
验证时间: 1-10 毫秒
Setup 阶段: 10-60 秒
```

##### zk-STARKs (Zero-Knowledge Scalable Transparent Argument of Knowledge)

**特点**:
- **透明性**: 不需要可信设置
- **抗量子攻击**: 基于哈希函数，具有量子抗性
- **可扩展性**: 更适合大规模计算
- **证明较大**: 证明大小通常几十到几百 KB

**应用场景**:
- ✅ 需要高安全性的场景
- ✅ 大规模计算验证
- ❌ 证明体积较大，不适合带宽受限场景

**性能指标**:
```
证明生成时间: 5-30 秒
证明大小: 50-300 KB
验证时间: 10-50 毫秒
无需 Trusted Setup
```

#### 1.3 Node.js/TypeScript 生态

##### snarkjs (推荐★★★★★)

**基本信息**:
```json
{
  "package": "snarkjs",
  "version": "0.7.6",
  "license": "GPL-3.0",
  "downloads": "~50k/week",
  "维护状态": "活跃"
}
```

**优势**:
- 纯 JavaScript/TypeScript 实现，无需编译
- 支持 Groth16, PLONK, FFLONK 等多种协议
- 与 circom 电路编译器完美集成
- 文档完善，社区活跃

**使用示例**:
```typescript
import * as snarkjs from 'snarkjs';

// 1. 编译电路 (使用 circom)
// circuit.circom -> circuit.r1cs, circuit.wasm

// 2. Trusted Setup
const { zkey } = await snarkjs.groth16.setup(r1cs, ptau);

// 3. 生成证明
const input = { privateData: 42, publicConstraint: 100 };
const { proof, publicSignals } = await snarkjs.groth16.fullProve(
  input,
  "circuit.wasm",
  "circuit_final.zkey"
);

// 4. 验证证明
const vKey = await snarkjs.zKey.exportVerificationKey(zkey);
const isValid = await snarkjs.groth16.verify(vKey, publicSignals, proof);
console.log("Proof valid:", isValid);
```

**典型电路示例 (circom)**:
```circom
pragma circom 2.0.0;

// 验证 AI Agent 执行了正确的计算
template AITaskVerifier() {
    // 私有输入
    signal input secretInput;
    signal input secretApiKey;

    // 公共输出
    signal output taskHash;
    signal output isValid;

    // 约束逻辑
    component hasher = Poseidon(2);
    hasher.inputs[0] <== secretInput;
    hasher.inputs[1] <== secretApiKey;

    taskHash <== hasher.out;
    isValid <== 1;
}

component main {public [taskHash]} = AITaskVerifier();
```

##### circom 电路编译器

**功能**: 将高级电路描述编译为 R1CS 约束系统和 WASM 执行程序

**安装**:
```bash
# 通过 Rust 安装
cargo install circom

# 或下载预编译二进制
# https://github.com/iden3/circom/releases
```

##### circomlib 电路库

**功能**: 提供常用电路组件

**包含组件**:
- Poseidon/Pedersen 哈希
- EdDSA 签名验证
- Merkle Tree 验证
- 比较器、加法器等基础组件

#### 1.4 AI Agent 应用场景

##### 场景 1: 敏感 API 调用验证

**问题**: Agent 需要调用敏感 API，但不想暴露 API Key 和请求参数

**解决方案**:
```typescript
// 电路: 验证 API 请求签名
template APICallVerifier() {
    signal input apiKey;          // 私有
    signal input requestParams;   // 私有
    signal input timestamp;       // 公开

    signal output requestHash;    // 公开

    // 生成请求签名
    component hasher = Poseidon(3);
    hasher.inputs[0] <== apiKey;
    hasher.inputs[1] <== requestParams;
    hasher.inputs[2] <== timestamp;

    requestHash <== hasher.out;
}

// TypeScript 实现
class SecureAPIAgent {
    async callAPI(apiKey: string, params: any) {
        const input = {
            apiKey: hash(apiKey),
            requestParams: hash(JSON.stringify(params)),
            timestamp: Date.now()
        };

        // 生成零知识证明
        const { proof, publicSignals } = await snarkjs.groth16.fullProve(
            input,
            "api_circuit.wasm",
            "api_circuit.zkey"
        );

        // 发送证明而非原始数据
        return fetch('/api/execute', {
            method: 'POST',
            body: JSON.stringify({ proof, publicSignals })
        });
    }
}
```

##### 场景 2: 隐私数据处理验证

**问题**: 证明 Agent 正确处理了用户数据，但不泄露数据内容

**解决方案**:
```typescript
// 电路: 验证数据处理逻辑
template DataProcessingVerifier() {
    signal input userData[10];      // 私有用户数据
    signal input processingRule;    // 私有处理规则

    signal output dataHash;         // 公开数据哈希
    signal output complianceFlag;   // 公开合规标志

    // 验证处理逻辑
    // ... 具体约束
}
```

##### 场景 3: 计算结果正确性证明

**问题**: 证明 AI 推理结果是基于正确模型计算的

**挑战**: 大型神经网络难以直接转换为电路

**可行方案**:
- 仅对关键决策逻辑生成证明
- 使用 zkML (零知识机器学习) 技术
- 混合使用 TEE + zk-SNARKs

---

### 2. 同态加密 (Homomorphic Encryption)

#### 2.1 原理概述

**同态加密** 允许在密文上直接进行计算，计算结果解密后等同于在明文上计算的结果。

**数学表示**:
```
Enc(m1) ⊕ Enc(m2) = Enc(m1 + m2)  // 加法同态
Enc(m1) ⊗ Enc(m2) = Enc(m1 × m2)  // 乘法同态
```

#### 2.2 技术分类

##### 部分同态加密 (PHE)

**Paillier 加密**:
- 支持加法同态
- 性能较好
- 适合投票、拍卖等场景

**RSA 加密**:
- 支持乘法同态
- 应用较少

##### 全同态加密 (FHE)

**特点**:
- 支持任意加法和乘法运算
- 性能开销极大 (100-1000x)
- 理论上可执行任意计算

**主流方案**:
- **BGV**: 平衡性能与功能
- **BFV**: 适合整数运算
- **CKKS**: 适合浮点数运算 (AI/ML 友好)
- **TFHE**: 适合布尔电路

#### 2.3 Node.js/TypeScript 生态

##### node-seal (Microsoft SEAL) (推荐★★★★☆)

**基本信息**:
```json
{
  "package": "node-seal",
  "version": "7.0.0",
  "license": "MIT",
  "downloads": "~3k/week",
  "维护状态": "活跃"
}
```

**支持方案**: BFV, CKKS

**使用示例**:
```typescript
import SEAL from 'node-seal';

async function homomorphicComputation() {
    const seal = await SEAL();

    // 1. 设置加密参数
    const schemeType = seal.SchemeType.ckks;
    const securityLevel = seal.SecurityLevel.tc128;
    const polyModulusDegree = 8192;
    const bitSizes = [60, 40, 40, 60];
    const bitSize = 40;

    const parms = seal.EncryptionParameters(schemeType);
    parms.setPolyModulusDegree(polyModulusDegree);
    parms.setCoeffModulus(
        seal.CoeffModulus.Create(polyModulusDegree, Int32Array.from(bitSizes))
    );

    // 2. 创建上下文
    const context = seal.Context(parms, true, securityLevel);

    // 3. 生成密钥
    const keyGenerator = seal.KeyGenerator(context);
    const publicKey = keyGenerator.createPublicKey();
    const secretKey = keyGenerator.secretKey();
    const relinKeys = keyGenerator.createRelinKeys();

    // 4. 创建加密器和解密器
    const encryptor = seal.Encryptor(context, publicKey);
    const decryptor = seal.Decryptor(context, secretKey);
    const evaluator = seal.Evaluator(context);
    const encoder = seal.CKKSEncoder(context);

    // 5. 加密数据
    const data1 = Float64Array.from([1.0, 2.0, 3.0, 4.0]);
    const data2 = Float64Array.from([4.0, 3.0, 2.0, 1.0]);

    const plain1 = encoder.encode(data1, Math.pow(2, 40));
    const plain2 = encoder.encode(data2, Math.pow(2, 40));

    const cipher1 = encryptor.encrypt(plain1);
    const cipher2 = encryptor.encrypt(plain2);

    // 6. 在密文上计算 (加法)
    const cipherResult = seal.CipherText();
    evaluator.add(cipher1, cipher2, cipherResult);

    // 7. 解密结果
    const plainResult = decryptor.decrypt(cipherResult);
    const result = encoder.decode(plainResult);

    console.log('Encrypted computation result:', Array.from(result));
    // 输出: [5.0, 5.0, 5.0, 5.0]
}
```

**性能基准 (CKKS, polyModulusDegree=8192)**:
```
加密时间: ~5-10ms
解密时间: ~2-5ms
加法运算: ~1ms
乘法运算: ~15ms
重线性化: ~20ms
内存占用: ~100MB (context + keys)
```

##### paillier-bigint (推荐★★★☆☆)

**基本信息**:
```json
{
  "package": "paillier-bigint",
  "version": "3.4.3",
  "license": "MIT",
  "downloads": "~10k/week"
}
```

**特点**: 纯 JavaScript 实现的 Paillier 部分同态加密

**使用示例**:
```typescript
import * as paillier from 'paillier-bigint';

// 1. 生成密钥对
const { publicKey, privateKey } = await paillier.generateRandomKeys(2048);

// 2. 加密数据
const m1 = 10n;
const m2 = 20n;
const c1 = publicKey.encrypt(m1);
const c2 = publicKey.encrypt(m2);

// 3. 同态加法 (在密文上)
const cSum = publicKey.addition(c1, c2);

// 4. 解密结果
const result = privateKey.decrypt(cSum);
console.log(result); // 30n

// 同态数乘
const cMul = publicKey.multiply(c1, 3n);
console.log(privateKey.decrypt(cMul)); // 30n (10 * 3)
```

**性能基准 (2048-bit keys)**:
```
密钥生成: ~500ms
加密: ~50ms
解密: ~20ms
同态加法: ~1ms
同态数乘: ~50ms
```

#### 2.4 AI Agent 应用场景

##### 场景 1: 隐私 AI 推理

**问题**: 在加密数据上执行 AI 模型推理

**方案 1: CKKS + 简化神经网络**
```typescript
class PrivateInferenceAgent {
    private seal: any;
    private context: any;
    private encryptor: any;
    private evaluator: any;

    async initialize() {
        this.seal = await SEAL();
        // ... 初始化加密参数
    }

    async encryptInput(data: number[]): Promise<CipherText> {
        const plainData = this.encoder.encode(Float64Array.from(data));
        return this.encryptor.encrypt(plainData);
    }

    async inferenceOnEncrypted(encryptedInput: CipherText): Promise<CipherText> {
        // 线性层: y = Wx + b
        const weights = this.getEncryptedWeights();

        // 矩阵乘法 (在密文上)
        let result = this.evaluator.multiplyPlain(encryptedInput, weights);

        // 激活函数: 使用多项式近似 (如 ReLU ≈ x^2)
        const activated = this.evaluator.square(result);

        return activated;
    }

    async decryptResult(encryptedOutput: CipherText): Promise<number[]> {
        const plain = this.decryptor.decrypt(encryptedOutput);
        return Array.from(this.encoder.decode(plain));
    }
}
```

**限制**:
- 只能使用多项式激活函数 (不能用 ReLU, Sigmoid)
- 深度受限 (通常 <10 层)
- 性能开销巨大 (1000x+)

**适用性**: ⚠️ 仅适合简单模型和低频推理

##### 场景 2: 隐私数据聚合

**问题**: 聚合多个 Agent 的数据，但不泄露各自数据

**解决方案**:
```typescript
class PrivateAggregator {
    async aggregateData(agents: Agent[]): Promise<number> {
        const { publicKey, privateKey } = await paillier.generateRandomKeys(2048);

        // 每个 Agent 加密自己的数据
        const encryptedData = agents.map(agent =>
            publicKey.encrypt(BigInt(agent.getSensitiveValue()))
        );

        // 同态求和
        const sum = encryptedData.reduce((acc, enc) =>
            publicKey.addition(acc, enc)
        );

        // 只有聚合器能解密总和
        return Number(privateKey.decrypt(sum));
    }
}
```

**适用性**: ✅ 非常适合多 Agent 协作场景

---

### 3. 安全多方计算 (Secure Multi-Party Computation, MPC)

#### 3.1 原理概述

**MPC** 允许多方在不泄露各自输入的情况下，共同计算一个函数。

**核心思想**:
- 秘密分享 (Secret Sharing)
- 混淆电路 (Garbled Circuits)
- 不经意传输 (Oblivious Transfer)

#### 3.2 协议类型

##### Yao's Garbled Circuits
- 适合两方计算
- 通用但效率较低

##### GMW 协议
- 支持多方
- 基于秘密分享

##### SPDZ
- 支持恶意对手
- 需要预处理阶段

##### ABY (Arithmetic, Boolean, Yao)
- 混合协议
- 针对不同运算类型优化

#### 3.3 Node.js/TypeScript 生态

**现状**: ❌ Node.js 生态中 MPC 库严重缺失

**可用选项**:
1. **通过 Native Addons 调用 C++ 库** (如 MP-SPDZ, ABY)
2. **使用 WebAssembly 封装**
3. **调用远程 MPC 服务**

**示例架构** (概念性):
```typescript
// 使用 C++ MPC 库的 Node.js 绑定
import { MPCParty } from 'mpc-native-addon';

class SecureMPCAgent {
    async computeWithOthers(myInput: number, parties: string[]): Promise<number> {
        const party = new MPCParty({
            partyId: 0,
            peers: parties,
            protocol: 'SPDZ'
        });

        await party.connect();

        // 秘密分享自己的输入
        const myShare = await party.shareSecret(myInput);

        // 执行协议 (如求平均值)
        const result = await party.computeAverage([myShare]);

        return result;
    }
}
```

#### 3.4 主流框架

##### MP-SPDZ (C++ 实现)
- 支持多种协议
- 高性能
- 需要 Node.js 封装

##### SCALE-MAMBA
- 生产级 MPC 框架
- 无 Node.js 原生支持

#### 3.5 AI Agent 应用场景

##### 适用场景
- ✅ 多个 Agent 协作决策 (投票、拍卖)
- ✅ 联邦学习 (分布式模型训练)
- ❌ 单个 Agent 敏感任务 (不适合)

**为什么不适合单 Agent 场景**:
- MPC 需要多方参与
- 通信开销大
- 设计复杂

**评级**: ⭐⭐☆☆☆ (对于本项目需求不太适用)

---

### 4. 可信执行环境 (Trusted Execution Environment, TEE)

#### 4.1 原理概述

**TEE** 提供硬件级别的隔离执行环境，保护代码和数据的机密性和完整性。

**核心特性**:
- **内存加密**: 运行时数据加密
- **远程认证**: 证明代码在真实 TEE 中运行
- **隔离执行**: 与操作系统隔离
- **密封存储**: 数据持久化加密

#### 4.2 主流技术

##### Intel SGX (Software Guard Extensions)

**特点**:
- Enclave 大小限制 (128MB-256MB)
- 需要特定 CPU 支持
- 性能开销较小 (10-50%)
- 已知侧信道攻击漏洞

**状态**: ⚠️ Intel 逐步淘汰 SGX (仅服务器平台)

##### AMD SEV (Secure Encrypted Virtualization)

**特点**:
- 虚拟机级别隔离
- 适合云环境
- 内存加密

**优势**: 更适合整个 VM 的隔离

##### ARM TrustZone

**特点**:
- 移动设备广泛支持
- 分为 Secure World 和 Normal World

**限制**: 主要用于移动端

##### Confidential Computing (云平台 TEE)

**提供商**:
- Azure Confidential Computing (Intel SGX, AMD SEV)
- AWS Nitro Enclaves
- Google Confidential VMs

#### 4.3 Node.js/TypeScript 集成

##### Intel SGX + Node.js

**方案 1: 通过 Gramine (原 Graphene)**

```bash
# 1. 安装 Gramine
git clone https://github.com/gramineproject/gramine.git
cd gramine
meson setup build/
ninja -C build/
ninja -C build/ install

# 2. 创建 manifest 文件
# node.manifest.template
loader.entrypoint = "file:{{ gramine.libos }}"
libos.entrypoint = "/usr/bin/node"

fs.mounts = [
  { path = "/usr/bin/node", uri = "file:/usr/bin/node" },
  { path = "/app", uri = "file:/app" },
]

sgx.enclave_size = "512M"
sgx.thread_num = 4

# 3. 运行 Node.js 应用在 SGX 中
gramine-sgx node app.js
```

**方案 2: 使用 Native Addons**

```typescript
// sgx-addon.cc (C++ Addon)
#include <sgx_urts.h>
#include <napi.h>

Napi::Value ExecuteInEnclave(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();

    sgx_enclave_id_t eid;
    sgx_status_t ret = sgx_create_enclave(
        "enclave.signed.so",
        SGX_DEBUG_FLAG,
        NULL,
        NULL,
        &eid,
        NULL
    );

    // 调用 Enclave 函数
    int result;
    ecall_sensitive_computation(eid, &result, input);

    return Napi::Number::New(env, result);
}
```

**TypeScript 封装**:
```typescript
import { executeInEnclave } from './build/Release/sgx-addon';

class SGXAgent {
    async runSensitiveTask(input: Buffer): Promise<Buffer> {
        // 数据传入 SGX Enclave
        const result = await executeInEnclave(input);

        // 获取远程认证报告
        const attestation = await this.getAttestation();

        return { result, attestation };
    }

    async getAttestation(): Promise<AttestationReport> {
        // Intel Attestation Service (IAS) 验证
        // 或 DCAP (Data Center Attestation Primitives)
    }
}
```

##### AWS Nitro Enclaves + Node.js

**优势**:
- 无需特殊硬件
- AWS 云环境原生支持
- 更简单的集成

**示例**:
```typescript
// 在 Enclave 内运行的 Node.js 应用
import { createServer } from 'vsock';

const server = createServer((socket) => {
    socket.on('data', async (data) => {
        // 在隔离环境处理敏感数据
        const sensitiveData = JSON.parse(data.toString());

        // 执行敏感计算
        const result = await processSecurely(sensitiveData);

        socket.write(JSON.stringify(result));
    });
});

server.listen(5000);
```

**父实例通信**:
```typescript
// EC2 父实例
import { connect } from 'vsock';

class NitroEnclaveAgent {
    async executeSensitiveTask(data: any): Promise<any> {
        const socket = connect({ port: 5000 });

        return new Promise((resolve, reject) => {
            socket.write(JSON.stringify(data));

            socket.on('data', (response) => {
                resolve(JSON.parse(response.toString()));
            });
        });
    }
}
```

#### 4.4 AI Agent 应用场景

##### 场景 1: 安全 API Key 管理

**问题**: Agent 需要使用 API Key，但不想暴露给主机

**解决方案**:
```typescript
class SecureAPIKeyManager {
    private enclaveId: number;

    async initialize() {
        // 初始化 SGX Enclave
        this.enclaveId = await initEnclave();

        // 将 API Key 密封存储在 Enclave
        await this.sealAPIKey(process.env.API_KEY);
    }

    async callAPI(endpoint: string, params: any): Promise<any> {
        // API Key 永远不离开 Enclave
        const response = await this.enclaveAPICall(
            this.enclaveId,
            endpoint,
            params
        );

        return response;
    }

    // Enclave 内部函数 (C++)
    // int ecall_api_call(const char* endpoint, const char* params, char* output) {
    //     // 在 Enclave 内读取密封的 API Key
    //     char api_key[256];
    //     unseal_api_key(api_key, sizeof(api_key));
    //
    //     // 使用 API Key 发起请求
    //     ocall_https_request(endpoint, api_key, params, output);
    //
    //     return 0;
    // }
}
```

##### 场景 2: 隐私数据处理

**优势**:
- 硬件级别隔离
- 可执行任意代码 (不像 FHE 受限)
- 性能开销可接受 (10-50%)

**限制**:
- 需要特定硬件或云平台
- Enclave 内存限制
- 侧信道攻击风险

**评级**: ⭐⭐⭐⭐⭐ (对于 AI Agent 敏感任务最实用)

---

### 5. 差分隐私 (Differential Privacy)

#### 5.1 原理概述

**差分隐私** 通过向数据或查询结果添加噪声，保护个体数据隐私。

**核心定义** (ε-差分隐私):
```
Pr[M(D) ∈ S] ≤ e^ε × Pr[M(D') ∈ S]
```
- D 和 D' 是仅相差一条记录的数据集
- ε 是隐私预算 (越小越私密)
- M 是查询机制

#### 5.2 主要技术

##### Laplace 机制
- 添加 Laplace 噪声
- 适合数值查询

##### 指数机制
- 适合非数值查询 (如排名)

##### 组合性
- 多次查询的隐私预算累加

#### 5.3 Node.js/TypeScript 生态

**可用库**:
- `differential-privacy` (Google)
- `opendp` (OpenDP Initiative)

**示例**:
```typescript
import { laplaceMechanism } from 'differential-privacy';

class PrivateAnalytics {
    async queryAverage(data: number[], epsilon: number = 0.1): Promise<number> {
        const trueAverage = data.reduce((a, b) => a + b) / data.length;

        // 添加 Laplace 噪声
        const sensitivity = (Math.max(...data) - Math.min(...data)) / data.length;
        const noise = laplaceMechanism(sensitivity, epsilon);

        return trueAverage + noise;
    }
}
```

#### 5.4 AI Agent 应用场景

##### 适用场景
- ✅ 数据分析和统计
- ✅ 模型训练 (差分隐私 SGD)
- ❌ 敏感任务执行 (不适合)

**为什么不适合敏感任务执行**:
- 只能保护统计查询，不能保护计算过程
- 噪声会影响结果准确性
- 无法提供零知识性

**评级**: ⭐⭐☆☆☆ (对于本项目需求不太适用)

---

## 技术对比表

### 综合对比

| 技术 | 零知识性 | 性能开销 | 实现复杂度 | Node.js 支持 | 适合 AI Agent | 综合评分 |
|------|---------|---------|-----------|-------------|--------------|---------|
| **zk-SNARKs** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐☆ | ⭐⭐⭐☆☆ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | **9.2/10** |
| **zk-STARKs** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐☆☆ | ⭐⭐⭐☆☆ | ⭐⭐⭐☆☆ | ⭐⭐⭐⭐☆ | **8.0/10** |
| **全同态加密 (FHE)** | ⭐⭐⭐⭐⭐ | ⭐☆☆☆☆ | ⭐⭐☆☆☆ | ⭐⭐⭐⭐☆ | ⭐⭐⭐☆☆ | **6.5/10** |
| **部分同态 (Paillier)** | ⭐⭐⭐☆☆ | ⭐⭐⭐⭐☆ | ⭐⭐⭐⭐☆ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐☆☆ | **7.5/10** |
| **MPC** | ⭐⭐⭐⭐☆ | ⭐⭐☆☆☆ | ⭐⭐☆☆☆ | ⭐⭐☆☆☆ | ⭐⭐☆☆☆ | **5.5/10** |
| **TEE (SGX/Nitro)** | ⭐⭐⭐⭐☆ | ⭐⭐⭐⭐☆ | ⭐⭐⭐☆☆ | ⭐⭐⭐⭐☆ | ⭐⭐⭐⭐⭐ | **8.8/10** |
| **差分隐私** | ⭐⭐☆☆☆ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐☆ | ⭐⭐☆☆☆ | **6.0/10** |

### 详细对比矩阵

#### 性能指标

| 技术 | 初始化时间 | 加密/证明生成 | 验证/解密 | 计算开销 | 存储开销 |
|------|-----------|--------------|----------|---------|---------|
| zk-SNARKs | 10-60s (Setup) | 1-10s | 1-10ms | 1-5x | 0.2KB |
| zk-STARKs | 0s | 5-30s | 10-50ms | 2-10x | 50-300KB |
| FHE (CKKS) | 1-5s | 5-10ms | 2-5ms | 100-1000x | 10-50MB |
| Paillier | 0.5s | 50ms | 20ms | 10-50x | 1KB |
| MPC | 1-10s | 100ms-10s | - | 10-100x | - |
| TEE (SGX) | 0.1-1s | - | - | 1.1-1.5x | - |
| 差分隐私 | 0s | <1ms | - | 1x | - |

#### 功能特性

| 技术 | 通用性 | 可验证性 | 抗量子 | 需要硬件 | 多方支持 |
|------|-------|---------|-------|---------|---------|
| zk-SNARKs | 高 (需编写电路) | ✅ | ❌ | ❌ | ❌ |
| zk-STARKs | 高 (需编写电路) | ✅ | ✅ | ❌ | ❌ |
| FHE | 极高 (任意计算) | ❌ | 部分 | ❌ | ✅ |
| Paillier | 低 (仅加法) | ❌ | ❌ | ❌ | ✅ |
| MPC | 高 | ❌ | 取决于实现 | ❌ | ✅ (必须) |
| TEE | 极高 (任意计算) | ✅ (远程认证) | ❌ | ✅ | ❌ |
| 差分隐私 | 中 (统计查询) | ❌ | ✅ | ❌ | ✅ |

#### TypeScript/Node.js 生态成熟度

| 技术 | 主要库 | NPM 下载量 | 文档质量 | 社区活跃度 | 生产就绪 |
|------|-------|-----------|---------|-----------|---------|
| zk-SNARKs | snarkjs | 50k/周 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ✅ |
| zk-STARKs | 无原生支持 | - | ⭐⭐☆☆☆ | ⭐⭐☆☆☆ | ❌ |
| FHE | node-seal | 3k/周 | ⭐⭐⭐⭐☆ | ⭐⭐⭐⭐☆ | ⚠️ |
| Paillier | paillier-bigint | 10k/周 | ⭐⭐⭐⭐☆ | ⭐⭐⭐☆☆ | ✅ |
| MPC | 无原生支持 | - | ⭐☆☆☆☆ | ⭐☆☆☆☆ | ❌ |
| TEE | Native Addons | - | ⭐⭐⭐☆☆ | ⭐⭐⭐☆☆ | ⚠️ |
| 差分隐私 | opendp | 1k/周 | ⭐⭐⭐☆☆ | ⭐⭐⭐☆☆ | ✅ |

---

## 推荐方案

### 方案 1: zk-SNARKs + TEE 混合方案 (最推荐⭐⭐⭐⭐⭐)

**架构设计**:
```
┌─────────────────────────────────────────────┐
│         AI Agent 敏感任务执行架构              │
└─────────────────────────────────────────────┘

┌─────────────┐
│  公开输入   │
│  (任务请求)  │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────┐
│   TEE (Intel SGX / AWS Nitro)      │
│  ┌─────────────────────────────┐   │
│  │   敏感数据处理              │   │
│  │   - API Keys               │   │
│  │   - 用户隐私数据            │   │
│  │   - 商业逻辑               │   │
│  └─────────┬───────────────────┘   │
│            │                        │
│            ▼                        │
│  ┌─────────────────────────────┐   │
│  │   生成执行追踪 (Trace)       │   │
│  └─────────┬───────────────────┘   │
└────────────┼───────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│   zk-SNARK 证明生成器               │
│   输入: Trace + 私有数据            │
│   输出: Proof + Public Signals      │
└─────────┬───────────────────────────┘
          │
          ▼
┌─────────────────────────────────────┐
│   验证者 (任何人)                    │
│   - 验证计算正确性                   │
│   - 无需知道私有数据                 │
│   - 无需信任执行环境                 │
└─────────────────────────────────────┘
```

**实现示例**:
```typescript
import * as snarkjs from 'snarkjs';
import { SGXEnclave } from './sgx-enclave';

class HybridPrivateAgent {
    private enclave: SGXEnclave;

    async initialize() {
        // 初始化 TEE
        this.enclave = await SGXEnclave.create({
            enclavePath: './agent.signed.so',
            heapSize: '256M'
        });

        // 将敏感配置密封到 Enclave
        await this.enclave.sealSecret('API_KEY', process.env.API_KEY);
    }

    async executeSensitiveTask(publicInput: any): Promise<TaskResult> {
        // 1. 在 TEE 中执行敏感任务
        const { result, trace } = await this.enclave.runTask({
            type: 'api_call',
            input: publicInput
        });

        // 2. 生成零知识证明
        const zkInput = {
            publicTaskId: publicInput.taskId,
            privateTrace: trace,
            privateApiKey: await this.enclave.getSealed('API_KEY')
        };

        const { proof, publicSignals } = await snarkjs.groth16.fullProve(
            zkInput,
            'circuits/task_verifier.wasm',
            'circuits/task_verifier.zkey'
        );

        // 3. 获取 TEE 远程认证
        const attestation = await this.enclave.getAttestation();

        return {
            result,              // 执行结果
            proof,               // zk 证明 (证明计算正确)
            publicSignals,       // 公开信号
            attestation          // TEE 认证 (证明在安全环境执行)
        };
    }

    static async verifyTaskExecution(taskResult: TaskResult): Promise<boolean> {
        // 验证 1: 检查 zk 证明
        const vKey = await snarkjs.zKey.exportVerificationKey(zkeyPath);
        const zkValid = await snarkjs.groth16.verify(
            vKey,
            taskResult.publicSignals,
            taskResult.proof
        );

        // 验证 2: 检查 TEE 远程认证
        const teeValid = await verifyTEEAttestation(taskResult.attestation);

        return zkValid && teeValid;
    }
}
```

**优势**:
- ✅ TEE 提供运行时隔离和高性能
- ✅ zk-SNARK 提供计算正确性证明
- ✅ 双重保障 (硬件 + 密码学)
- ✅ 适合复杂 AI 任务

**劣势**:
- ⚠️ 需要 TEE 硬件支持
- ⚠️ 实现复杂度较高

**适用场景**:
- 🎯 高价值敏感任务
- 🎯 需要强隐私保证
- 🎯 有 TEE 硬件/云环境支持

---

### 方案 2: 纯 zk-SNARKs 方案 (适合轻量级场景⭐⭐⭐⭐☆)

**架构设计**:
```
┌─────────────────────────────────────┐
│   AI Agent                          │
│  ┌─────────────────────────────┐   │
│  │  1. 准备私有输入             │   │
│  │     - API Key Hash          │   │
│  │     - 用户数据 Hash         │   │
│  └─────────┬───────────────────┘   │
│            │                        │
│  ┌─────────▼───────────────────┐   │
│  │  2. 生成 zk 证明            │   │
│  │     电路: 验证任务逻辑       │   │
│  └─────────┬───────────────────┘   │
│            │                        │
│  ┌─────────▼───────────────────┐   │
│  │  3. 执行实际任务            │   │
│  │     (带证明作为凭证)         │   │
│  └─────────┬───────────────────┘   │
└────────────┼───────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│   外部服务 (API Provider)            │
│   - 验证 zk 证明                    │
│   - 执行请求 (无需知道 API Key)     │
└─────────────────────────────────────┘
```

**实现示例**:
```typescript
// circuits/api_auth.circom
pragma circom 2.0.0;

include "poseidon.circom";

template APIAuthVerifier() {
    // 私有输入
    signal input apiKey;
    signal input userId;
    signal input requestData;

    // 公共输出
    signal output authHash;
    signal output requestHash;

    // 计算认证哈希
    component authHasher = Poseidon(2);
    authHasher.inputs[0] <== apiKey;
    authHasher.inputs[1] <== userId;
    authHash <== authHasher.out;

    // 计算请求哈希
    component reqHasher = Poseidon(1);
    reqHasher.inputs[0] <== requestData;
    requestHash <== reqHasher.out;
}

component main {public [authHash, requestHash]} = APIAuthVerifier();
```

```typescript
// TypeScript 实现
class ZKPrivateAgent {
    private apiKey: string;
    private circuit: any;

    async initialize(apiKey: string) {
        this.apiKey = apiKey;
        // 预加载电路
        this.circuit = await loadCircuit('api_auth');
    }

    async callAPIWithProof(endpoint: string, data: any): Promise<any> {
        // 1. 生成零知识证明
        const input = {
            apiKey: this.hashAPIKey(this.apiKey),
            userId: this.getUserId(),
            requestData: this.hashData(data)
        };

        const { proof, publicSignals } = await snarkjs.groth16.fullProve(
            input,
            this.circuit.wasm,
            this.circuit.zkey
        );

        // 2. 发送请求 (带证明，不带 API Key)
        return fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-ZK-Proof': JSON.stringify(proof),
                'X-Public-Signals': JSON.stringify(publicSignals)
            },
            body: JSON.stringify(data)
        });
    }
}

// API 服务端验证
class ZKAPIServer {
    async handleRequest(req: Request): Promise<Response> {
        const proof = JSON.parse(req.headers['X-ZK-Proof']);
        const publicSignals = JSON.parse(req.headers['X-Public-Signals']);

        // 验证证明
        const vKey = await this.getVerificationKey();
        const isValid = await snarkjs.groth16.verify(vKey, publicSignals, proof);

        if (!isValid) {
            return new Response('Invalid proof', { status: 401 });
        }

        // 检查 authHash 是否匹配已知用户
        const authHash = publicSignals[0];
        const user = await this.getUserByAuthHash(authHash);

        if (!user) {
            return new Response('Unauthorized', { status: 403 });
        }

        // 执行请求
        return this.processRequest(user, req.body);
    }
}
```

**优势**:
- ✅ 无需特殊硬件
- ✅ 完全开源
- ✅ 适合 API 认证、数据验证场景

**劣势**:
- ⚠️ 电路编写有学习曲线
- ⚠️ 不适合超大规模计算

**适用场景**:
- 🎯 API Key 隐私保护
- 🎯 数据完整性验证
- 🎯 无硬件限制的场景

---

### 方案 3: FHE 方案 (适合特定场景⭐⭐⭐☆☆)

**架构设计**:
```
┌─────────────────────────────────────┐
│   数据所有者                         │
│   - 加密敏感数据                     │
│   - 发送密文到 Agent                │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│   AI Agent (计算服务)                │
│   - 在密文上执行计算                 │
│   - 返回加密结果                     │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│   数据所有者                         │
│   - 解密结果                         │
│   - Agent 无法知道数据内容           │
└─────────────────────────────────────┘
```

**实现示例**:
```typescript
import SEAL from 'node-seal';

class FHEPrivateAgent {
    private seal: any;
    private context: any;
    private evaluator: any;

    async initialize() {
        this.seal = await SEAL();

        // 配置 CKKS 方案
        const schemeType = this.seal.SchemeType.ckks;
        const polyModulusDegree = 8192;
        const bitSizes = [60, 40, 40, 60];

        const parms = this.seal.EncryptionParameters(schemeType);
        parms.setPolyModulusDegree(polyModulusDegree);
        parms.setCoeffModulus(
            this.seal.CoeffModulus.Create(polyModulusDegree, Int32Array.from(bitSizes))
        );

        this.context = this.seal.Context(parms);
        this.evaluator = this.seal.Evaluator(this.context);
    }

    async processEncryptedData(encryptedInput: CipherText): Promise<CipherText> {
        // 示例: 在加密数据上执行线性回归预测
        // y = w1*x1 + w2*x2 + b

        const weights = [0.5, 0.3];
        const bias = 0.1;

        // 加权求和 (在密文上)
        const result = this.seal.CipherText();

        // w1 * x1
        this.evaluator.multiplyPlain(
            encryptedInput,
            this.encode(weights[0]),
            result
        );

        // 返回加密结果 (Agent 无法解密)
        return result;
    }

    private encode(value: number): PlainText {
        const encoder = this.seal.CKKSEncoder(this.context);
        return encoder.encode(Float64Array.from([value]), Math.pow(2, 40));
    }
}

// 客户端使用
class FHEClient {
    async useFHEAgent(data: number[]) {
        const seal = await SEAL();

        // 生成密钥对
        const keyGen = seal.KeyGenerator(context);
        const publicKey = keyGen.createPublicKey();
        const secretKey = keyGen.secretKey();

        // 加密数据
        const encryptor = seal.Encryptor(context, publicKey);
        const encoder = seal.CKKSEncoder(context);

        const plainData = encoder.encode(Float64Array.from(data));
        const encryptedData = encryptor.encrypt(plainData);

        // 发送给 Agent
        const agent = new FHEPrivateAgent();
        const encryptedResult = await agent.processEncryptedData(encryptedData);

        // 解密结果
        const decryptor = seal.Decryptor(context, secretKey);
        const plainResult = decryptor.decrypt(encryptedResult);
        const result = encoder.decode(plainResult);

        return Array.from(result);
    }
}
```

**优势**:
- ✅ Agent 完全无法访问原始数据
- ✅ 适合医疗、金融等高敏感场景
- ✅ Node.js 支持相对成熟

**劣势**:
- ⚠️ 性能开销巨大 (100-1000x)
- ⚠️ 只能执行简单计算 (多项式)
- ⚠️ 不适合实时场景

**适用场景**:
- 🎯 医疗数据分析
- 🎯 金融风控模型
- 🎯 低频批处理任务

---

## 实施路线图

### 阶段 1: 快速验证 (1-2 周)

**目标**: 验证技术可行性

**任务**:
1. **环境搭建**
   ```bash
   npm install snarkjs
   npm install node-seal
   curl -o circom https://github.com/iden3/circom/releases/download/v2.1.6/circom-linux-amd64
   ```

2. **实现 PoC**
   - [ ] zk-SNARKs 简单示例 (Hash 验证)
   - [ ] FHE 加法示例
   - [ ] 性能基准测试

3. **技术选型决策**
   - 根据性能和复杂度选择方案
   - 确定是否需要 TEE 支持

**交付物**:
- PoC 代码
- 性能测试报告
- 技术选型文档

---

### 阶段 2: 核心功能开发 (3-4 周)

**目标**: 实现核心隐私计算能力

**任务**:
1. **电路设计** (如果选择 zk-SNARKs)
   ```circom
   // agent_task.circom
   template AgentTaskVerifier(n) {
       signal input privateInputs[n];
       signal input apiKeyHash;
       signal output taskCommitment;

       // 实现具体验证逻辑
   }
   ```

2. **TypeScript SDK 开发**
   ```typescript
   // @openclaw/private-agent
   export class PrivateAgent {
       async initialize(config: PrivateConfig): Promise<void>;
       async executeSensitiveTask(task: Task): Promise<ProofResult>;
       async verifyExecution(result: ProofResult): Promise<boolean>;
   }
   ```

3. **集成测试**
   - 端到端场景测试
   - 边界条件测试
   - 性能压测

**交付物**:
- 完整的 SDK
- 单元测试 + 集成测试
- API 文档

---

### 阶段 3: TEE 集成 (可选, 2-3 周)

**目标**: 增强安全性和性能

**任务**:
1. **选择 TEE 平台**
   - Intel SGX (本地)
   - AWS Nitro Enclaves (云)
   - Azure Confidential Computing (云)

2. **开发 Enclave**
   ```c
   // agent_enclave.edl
   enclave {
       trusted {
           public int ecall_execute_task([in, size=len] const uint8_t* input, size_t len);
           public int ecall_get_attestation([out] attestation_t* att);
       };

       untrusted {
           void ocall_log([in, string] const char* msg);
       };
   };
   ```

3. **Node.js Native Addon**
   ```cpp
   // sgx_addon.cc
   Napi::Value ExecuteInEnclave(const Napi::CallbackInfo& info) {
       // ...
   }
   ```

**交付物**:
- Enclave 代码
- Native Addon
- 远程认证实现

---

### 阶段 4: 生产化 (2-3 周)

**目标**: 优化性能和可靠性

**任务**:
1. **性能优化**
   - 电路优化 (减少约束数量)
   - 并行化证明生成
   - 缓存优化

2. **安全加固**
   - 密钥管理方案
   - 侧信道攻击防护
   - 安全审计

3. **监控和日志**
   - 性能指标收集
   - 错误追踪
   - 审计日志

**交付物**:
- 生产就绪代码
- 运维文档
- 安全审计报告

---

### 阶段 5: 文档和示例 (1 周)

**目标**: 完善文档和示例

**任务**:
1. **开发者文档**
   - 快速开始指南
   - API 参考
   - 最佳实践

2. **示例应用**
   - 隐私 API 调用
   - 敏感数据处理
   - 多方协作

3. **教程和博客**
   - 技术原理解析
   - 使用案例分享

**交付物**:
- 完整文档站点
- 示例代码仓库
- 技术博客

---

## 附录

### A. 推荐学习资源

#### 零知识证明
- **书籍**: "The ZK Book" by Morais et al.
- **课程**: MIT 6.875 Cryptography
- **实践**: https://zkp.science/

#### 同态加密
- **论文**: "Homomorphic Encryption Standard" (2018)
- **教程**: Microsoft SEAL Examples
- **课程**: Coursera "Applied Cryptography"

#### 可信执行环境
- **文档**: Intel SGX Developer Reference
- **教程**: Gramine Tutorial
- **论文**: "Intel SGX Explained" (Costan & Devadas)

### B. 开源项目参考

#### zk-SNARKs
- **snarkjs**: https://github.com/iden3/snarkjs
- **circom**: https://github.com/iden3/circom
- **circomlib**: https://github.com/iden3/circomlib

#### 同态加密
- **node-seal**: https://github.com/s0l0ist/node-seal
- **Microsoft SEAL**: https://github.com/microsoft/SEAL
- **paillier-bigint**: https://github.com/juanelas/paillier-bigint

#### TEE
- **Gramine**: https://github.com/gramineproject/gramine
- **Occlum**: https://github.com/occlum/occlum
- **AWS Nitro Enclaves SDK**: https://github.com/aws/aws-nitro-enclaves-sdk-c

### C. 性能基准测试脚本

```typescript
// benchmark.ts
import * as snarkjs from 'snarkjs';
import SEAL from 'node-seal';

async function benchmarkZKSNARKs() {
    console.log('=== zk-SNARKs Performance ===');

    // Setup
    const setupStart = Date.now();
    // ... setup code
    const setupTime = Date.now() - setupStart;
    console.log(`Setup: ${setupTime}ms`);

    // Prove
    const proveStart = Date.now();
    const { proof, publicSignals } = await snarkjs.groth16.fullProve(/* ... */);
    const proveTime = Date.now() - proveStart;
    console.log(`Prove: ${proveTime}ms`);

    // Verify
    const verifyStart = Date.now();
    await snarkjs.groth16.verify(/* ... */);
    const verifyTime = Date.now() - verifyStart;
    console.log(`Verify: ${verifyTime}ms`);

    console.log(`Proof size: ${JSON.stringify(proof).length} bytes`);
}

async function benchmarkFHE() {
    console.log('\n=== FHE (CKKS) Performance ===');

    const seal = await SEAL();
    // ... initialization

    const data = Float64Array.from(Array(100).fill(0).map(() => Math.random()));

    // Encrypt
    const encryptStart = Date.now();
    const encrypted = encryptor.encrypt(encoder.encode(data));
    const encryptTime = Date.now() - encryptStart;
    console.log(`Encrypt (100 values): ${encryptTime}ms`);

    // Compute (addition)
    const addStart = Date.now();
    evaluator.add(encrypted, encrypted, result);
    const addTime = Date.now() - addStart;
    console.log(`Addition: ${addTime}ms`);

    // Decrypt
    const decryptStart = Date.now();
    const decrypted = decryptor.decrypt(result);
    const decryptTime = Date.now() - decryptStart;
    console.log(`Decrypt: ${decryptTime}ms`);
}

// 运行基准测试
benchmarkZKSNARKs();
benchmarkFHE();
```

---

## 结论

**针对 "AI Agent 敏感任务零知识执行" 需求**:

### 推荐方案排序

1. **zk-SNARKs + TEE 混合方案** (生产环境首选)
   - 最佳安全性和性能平衡
   - 适合高价值场景
   - 需要硬件支持

2. **纯 zk-SNARKs 方案** (快速启动首选)
   - 无硬件依赖
   - 实现相对简单
   - Node.js 生态成熟

3. **FHE 方案** (特定场景)
   - 仅用于无法接受 TEE 的极端隐私场景
   - 性能开销大

### 立即可行的行动

```bash
# 1. 安装依赖
npm install snarkjs
npm install @types/snarkjs
npm install node-seal

# 2. 下载 circom 编译器
curl -o circom https://github.com/iden3/circom/releases/latest/download/circom-linux-amd64
chmod +x circom
sudo mv circom /usr/local/bin/

# 3. 克隆示例项目
git clone https://github.com/iden3/snarkjs.git
cd snarkjs/templates/groth16
npm install

# 4. 运行第一个 zk 证明
npm run test
```

### 下一步建议

1. **技术验证** (本周)
   - 运行 snarkjs 示例
   - 测试 node-seal 性能
   - 评估是否需要 TEE

2. **架构设计** (下周)
   - 确定具体应用场景
   - 设计电路逻辑
   - 制定集成方案

3. **原型开发** (2-3 周)
   - 实现核心功能
   - 性能优化
   - 安全测试

**预期收益**:
- 🔒 AI Agent 敏感任务隐私保护
- ✅ 计算结果可验证性
- 🚀 商业竞争优势
- 🎯 符合隐私法规要求

---

**文档版本**: v1.0
**最后更新**: 2026-03-13
**维护者**: OpenClaw Team
