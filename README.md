# 🐱 咪来记账 — 猫咪主题微信小程序

一只可爱的猫咪记账助手，记录每一笔喵生，让理财变得有趣！

> **技术栈**: 微信小程序 + 云开发 CloudBase  
> **主题**: 暖橙猫咪风 🐾

---

## 🚀 快速开始

### 1. 准备工作
- [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)（稳定版）
- 微信小程序 AppID（前往 [mp.weixin.qq.com](https://mp.weixin.qq.com/) 注册）
- 开通云开发（在开发者工具中点击"云开发"按钮开通）

### 2. 配置云开发环境
1. 打开 `project.config.json`，将 `appid` 改为你自己的小程序 AppID
2. 在微信开发者工具中点击"云开发"，创建一个环境
3. 将环境 ID 填入 `miniprogram/app.js` 第 38 行的 `env` 字段
4. 或者直接删除/注释 `env` 字段，系统自动使用首个环境

### 3. 初始化数据库
1. 右键 `cloudfunctions/initDatabase` → 上传并部署
2. 在开发者工具中右键该云函数 → 高级调试 → 触发一次
3. 前往**云开发控制台 → 数据库**，确认集合已创建
4. 在 `records` 集合中手动添加索引：`_openid (升序)` + `recordDate (降序)` 为联合索引

### 4. 部署云函数
在开发者工具中，依次右键以下云函数 → **上传并部署**（云端安装依赖）：
- `initDatabase`
- `accounting`
- `statistics`
- `userManager`
- `dataManager`

### 5. 配置语音识别插件（可选）
> 📢 语音输入功能需要接入语音识别服务。推荐方案：

**方案一（推荐）：微信同声传译插件** — 免费、无需额外申请
1. 前往微信小程序[管理后台](https://mp.weixin.qq.com/)
2. 设置 → 第三方设置 → 添加插件
3. 搜索 `wx069ba97219f66d99`（微信同声传译）
4. 在 `app.json` 中添加插件配置
5. 修改 `voice-input/index.js` 中的识别调用代码

**方案二：百度语音 / 讯飞** — 需要申请 API Key
- 在云函数中调用第三方 SDK 进行语音识别

**方案三：纯文字记账** — 无需任何配置
- 直接使用文字输入即可，规则引擎会自动解析

### 6. 运行
点击开发者工具中的"编译"即可在模拟器中预览。

---

## 📂 项目结构

```
miniprogram/
├── app.js / app.json / app.wxss     ← 全局入口
├── theme.js                          ← 猫咪主题、等级、分类常量
├── styles/                           ← theme.wxss + common.wxss + animation.wxss
├── utils/                            ← 8个工具模块
│   ├── db.js         — 数据库CRUD封装
│   ├── ai.js         — AI解析引擎(规则+缓存+降级)
│   ├── voice.js      — 录音管理器封装
│   ├── format.js     — 金额/日期/文本格式化
│   ├── category.js   — 分类数据管理
│   ├── storage.js    — 本地存储封装
│   ├── chart-helper.js — 图表数据转换
│   └── validator.js  — 输入校验与安全过滤
├── pages/                            ← 6个页面
│   ├── accounting/   — 🐱 对话式记账
│   ├── records/      — 📋 消费流水
│   ├── record-detail/— 📝 记录详情
│   ├── statistics/   — 📊 统计分析
│   ├── profile/      — 👤 个人中心
│   └── settings/     — ⚙️ 系统设置
├── components/                       ← 13个组件
│   ├── cat-bubble/   — 猫咪对话气泡(带确认卡片)
│   ├── voice-input/  — 语音输入按钮(长按录音)
│   ├── cat-mascot/   — 猫咪吉祥物(6种表情)
│   ├── cat-loading/  — 猫咪加载动画(3种)
│   ├── cat-toast/    — 猫咪提示弹窗
│   ├── record-card/  — 消费记录卡片
│   ├── category-icon/— 分类图标
│   ├── chart-pie/    — 饼图(Canvas)
│   ├── chart-bar/    — 柱状图(Canvas)
│   ├── chart-line/   — 折线图(Canvas)
│   ├── date-picker/  — 周期选择器
│   └── budget-progress/— 预算进度条
├── images/                           ← 🎨 所有图标(PNG)
│   ├── tabbar/       — TabBar 图标(4组)
│   ├── categories/   — 分类图标(9个)
│   ├── mascot/       — 猫咪表情(6个)
│   ├── decorations/  — 装饰元素
│   └── common/       — 通用图标

cloudfunctions/
├── initDatabase/     — 一键初始化数据库集合
├── accounting/       — 记账核心(AI解析+CRUD)
├── statistics/       — 统计聚合+AI建议
├── userManager/      — 用户管理+手机号解密
└── dataManager/      — 数据导出导入
```

---

## 🎯 功能介绍

### 记账 (Tab 1)
- **对话式录入**：像聊天一样输入消费信息
- **AI 智能解析**：自动提取金额、分类、日期、备注
- **语音记账**：长按录音，自动转文字（需配置语音插件）
- **猫咪鼓励**：记账成功后随机猫咪风格鼓励语
- **确认机制**：解析后显示确认卡片，可修改后再保存

### 统计 (Tab 2)
- **周期切换**：日 / 周 / 月 / 年 自由切换
- **分类饼图**：环形饼图展示各分类支出占比
- **对比柱状图**：每日/每周消费金额对比（带日均线）
- **趋势折线图**：消费趋势分析（均线平滑）
- **AI 消费建议**：分析消费模式给出猫咪风格建议
- **预算追踪**：猫爪进度条可视化预算使用情况

### 流水 (Tab 3)
- **按日查看**：每天消费记录一览
- **分类筛选**：横滑分类胶囊快速过滤
- **记录卡片**：清晰的分类图标+金额+描述
- **详情编辑**：点击查看详情，支持编辑和删除
- **快捷入口**：右下角悬浮按钮快速记账

### 我的 (Tab 4)
- **微信登录**：微信授权获取头像和昵称
- **猫咪等级**：7级升级系统（小奶猫→猫财神）
- **预算设置**：月度预算 + 超支提醒阈值
- **主题切换**：暖橘/粉色/薰衣草 三款猫咪主题
- **数据导出**：CSV 格式导出到云存储
- **数据导入**：CSV 文件导入，自动去重

---

## 🎨 猫咪等级系统

| 等级 | 称号 | 条件 | 解锁 |
|------|------|------|------|
| 1 | 小奶猫 🐱 | 0笔 | 基础记账 |
| 2 | 幼猫 😺 | 10笔 | 自定义分类 |
| 3 | 家猫 😸 | 50笔 | 数据导出 |
| 4 | 聪明猫 😼 | 100笔 | AI消费建议 |
| 5 | 招财猫 🙀 | 200笔 | 高级图表 |
| 6 | 猫管家 😻 | 365笔 | 年度报告 |
| 7 | 猫财神 🤑 | 500笔 | 专属徽章 |

---

## 💾 数据库集合

| 集合 | 用途 | 关键字段 |
|------|------|----------|
| `users` | 用户信息+设置 | `_openid`, `catLevel`, `totalRecords` |
| `records` | 消费记录 | `_openid`, `amount`, `category`, `recordDate` |
| `categories` | 分类定义 | `name`, `icon`, `color`, `isDefault` |
| `budgets` | 预算追踪 | `_openid`, `month`, `amount`, `spent` |
| `ai_cache` | AI解析缓存 | `inputHash`, `parsed`, TTL 90天 |
| `export_logs` | 导出历史 | `_openid`, `fileId`, `recordCount` |

> ⚠️ 安全规则：所有集合设置了 `doc._openid == auth.openid`，仅创建者可读写

---

## 🔧 常见问题

**Q: 模拟器看不到图标？**  
A: 确认 `scripts/generate-icons.js` 已成功运行，且 `images/` 目录下有生成的 PNG 文件。

**Q: 云函数调用失败？**  
A: 检查云开发环境是否开通、云函数是否已部署、集合是否存在。

**Q: 语音输入没反应？**  
A: 语音识别需要单独配置插件或第三方服务，未配置时请使用文字输入。

**Q: 图表不显示？**  
A: Canvas 2D API 需要基础库 2.9.0+，当前项目配置为 3.16.1，已满足条件。

---

## 📝 License

Apache 2.0 — 猫咪记账，自由使用喵~