# 命名参考卡片 - OpenClaw Private Computation

## 📋 快速参考

```
╔═══════════════════════════════════════════════════════════════╗
║         OpenClaw Private Computation - 命名体系              ║
╚═══════════════════════════════════════════════════════════════╝

项目正式名称: OpenClaw Private Computation
宣传语: Zero-Knowledge Execution for Sensitive Agent Tasks

┌───────────────┬─────────────────────────────────────────────┐
│   平台        │   名称                                      │
├───────────────┼─────────────────────────────────────────────┤
│ npm           │ openclaw-private-computation                │
│ GitHub        │ ZhenRobotics/openclaw-private-computation   │
│ ClawHub       │ private-computation                         │
│ CLI 命令      │ openclaw                                    │
└───────────────┴─────────────────────────────────────────────┘
```

---

## 🔗 URL 映射

| 平台 | URL |
|------|-----|
| **npm** | https://npmjs.com/package/openclaw-private-computation |
| **GitHub** | https://github.com/ZhenRobotics/openclaw-private-computation |
| **ClawHub** | https://clawhub.ai/ZhenStaff/private-computation |

---

## 📦 安装命令

```bash
# npm 安装
npm install openclaw-private-computation

# ClawHub 安装
clawhub install private-computation

# 全局安装（CLI）
npm install -g openclaw-private-computation
```

---

## 💻 代码使用

```typescript
// 导入（所有平台统一）
import { PrivateAgent } from 'openclaw-private-computation';

// 初始化
const agent = new PrivateAgent({
  securityLevel: 'basic',
  audit: true
});
```

---

## 🎯 命名原则

### ClawHub
- **Skill 名称**: `private-computation`
  - 原因：简短、聚焦功能、避免重复前缀
  - 用户体验：`clawhub install private-computation`

### npm & GitHub
- **包名/仓库名**: `openclaw-private-computation`
  - 原因：完整描述性名称、SEO 友好、避免冲突
  - 用户体验：`npm install openclaw-private-computation`

### 命名一致性
- **导入名称**: 统一使用 npm 包名
- **文档引用**: 使用完整项目名 "OpenClaw Private Computation"
- **CLI 命令**: 简化为 `openclaw`

---

## 📊 平台对照表

| 操作 | ClawHub | npm |
|------|---------|-----|
| **安装** | `clawhub install private-computation` | `npm install openclaw-private-computation` |
| **导入** | `from 'openclaw-private-computation'` | `from 'openclaw-private-computation'` |
| **Skill 名** | `private-computation` | N/A |
| **包名** | N/A | `openclaw-private-computation` |
| **显示名** | OpenClaw Private Computation | OpenClaw Private Computation |

---

## ✅ 验证命令

```bash
# 检查 package.json
cat package.json | grep "name"
# 应显示: "name": "openclaw-private-computation"

# 检查 GitHub 仓库
git remote -v
# 应显示: ZhenRobotics/openclaw-private-computation

# 检查 ClawHub 上传文件
ls .clawhub-upload/
# 应显示: skill.md  readme.md
```

---

## 🚀 发布流程

### 1. npm 发布
```bash
npm login
npm publish
```

### 2. GitHub 发布
```bash
git tag v0.1.0
git push origin main --tags
```

### 3. ClawHub 上传
- 访问: https://clawhub.ai/upload
- 上传: `clawhub-private-computation.zip`
- Skill 名称: `private-computation`

---

## 📝 文档引用规范

### 在文档中提及时

**正式名称**（首次出现）:
```
OpenClaw Private Computation - Zero-Knowledge Execution for Sensitive Agent Tasks
```

**简称**（后续）:
```
OpenClaw Private Computation 或 OpenClaw PC
```

**技术引用**:
```typescript
// npm 包
npm install openclaw-private-computation

// ClawHub skill
clawhub install private-computation

// 代码导入
import { PrivateAgent } from 'openclaw-private-computation';
```

---

## 🎨 品牌一致性

### Logo/图标文本
```
OpenClaw PC
```

### 社交媒体标签
```
#OpenClaw #PrivateComputation #ZeroKnowledge #AIAgent
```

### GitHub Topics
```
privacy, private-computation, zero-knowledge, ai-agent,
security, encryption, typescript, openclaw
```

---

## 📞 支持链接

| 平台 | 链接 |
|------|------|
| GitHub Issues | https://github.com/ZhenRobotics/openclaw-private-computation/issues |
| npm Package | https://npmjs.com/package/openclaw-private-computation |
| ClawHub Skill | https://clawhub.ai/ZhenStaff/private-computation |
| Documentation | https://github.com/ZhenRobotics/openclaw-private-computation#readme |

---

**命名体系已完整确定！** ✅
