# Design Your Life

> 一张手绘风格的人生画布：把想法画成圈、连成线，让相关性自己浮现。
> AI 只做低打扰的提示与陪练，不替你决定。

**[在线体验](https://xztx-zbh.github.io/design-your-life/)** · **[GitHub 仓库](https://github.com/xztx-zbh/design-your-life)**

![screenshot](docs/screenshot.png)

## 演示

[![Design Your Life 演示](docs/demo.gif)](docs/demo.mp4)

约 62 秒中文旁白演示，含轻背景音乐。点击可看 1080p MP4；封面图见 [docs/demo-poster.png](docs/demo-poster.png)。

视频里的 Key 输入框为空；仓库不包含任何真实 Key。

## 这是什么

面对人生方向、职业转型、副业探索时，很多人不是没有选项，而是想法散在脑子里、摊不开。

Design Your Life 给你一张无限画布：

- 中间是一个手绘圆圈 **Design Your Life**，作为锚点；
- 双击空白处就能画一个圈，写下最近反复想到的事，新圈会自动和中心连一条线；
- 从圈右侧的小圆点拖出线，把两个想法连起来；
- 每个圈右上角显示「关联 N」，被连得越多，线越粗，越值得多看一眼；
- 点「让 AI 看看」，它会用另一种颜色的虚线提示可能的相关性，并给出「为什么连 / 组合叫什么 / 一个可忽略的下一步」；
- 你可以接受、否决或不再提示；也可以打开侧栏和 AI 多聊几轮。

没有进度条，没有完成度，没有“你该做决定了”。只画不选也可以。

## 功能

- 无限画布：拖空白平移、滚轮缩放、`Home` 回到中心
- 手绘渲染：确定性抖动路径，无图片纹理、无水印
- 节点：双击创建 / 编辑，自动从中心拉线，可拖动，可删除
- 连线：从节点右侧拖出；点线选中，`Delete` 删除
- 关联数：只统计用户线，数字越大线越粗
- AI 建议：图格半透明虚线，接受后变实线；每条最多 2 个建议
- 多轮对话：侧栏镜子角色，可收起
- 本地优先：画布、相机、聊天、设置都保存在浏览器；支持导出 / 导入完整 JSON
- 撤销 / 重做 60 步；自带 PWA manifest（离线缓存待补）
- 自带本地启发式 AI：没填 API Key 也能用（关键词 / 概念 / 共同邻居）

## 快速开始

```bash
git clone <your-repo-url>
cd DesignYourLife
npm install
npm run dev
```

打开 http://localhost:5200 。需要 Node.js 20+。

生产构建：

```bash
npm run build
npm run preview
```

## 接入你自己的 AI（BYOK）

**BYOK = Bring Your Own Key**：项目不提供、也不内置任何 Key。想接真实模型时，由使用者填写自己的 Key；不填则使用本地规则。

本项目没有后端，也不内置任何 Key。你可以带自己的 Key 来：

1. 点右上角 **⚙** 打开「接入你自己的 AI」；
2. 选择服务商（DeepSeek / OpenAI / Moonshot / 自定义）；
3. 填 Base URL、模型名和 API Key；
4. 点「测试连接」，成功后保存。

支持任何兼容 `POST {Base URL}/chat/completions` 的服务。常见配置：

| 服务商 | Base URL | 模型示例 |
|---|---|---|
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Moonshot | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |
| 自定义 | 你自己的代理地址 | 任意模型名 |

注意：

- Key 只保存在本机浏览器的 `localStorage`，请求由浏览器**直接**发往服务商，不经过本项目的中转服务器。
- 请不要在公共电脑上保存 Key；换电脑需要重新填写。
- 如果服务商不允许浏览器跨域请求，可以在 Base URL 填你自己部署的代理地址。
- 不填 Key 时，AI 建议与对话会自动退回本地规则，完全离线。

## 隐私与数据

- 所有画布数据默认只存在本机浏览器，不上传、不统计、无遥测。
- 「导出」得到的是完整 JSON，可随时备份；「导入」可恢复。
- 导出的 JSON **不包含** API Key。
- 当前版本没有云端同步和多人协作。

## 快捷键

| 操作 | 快捷键 |
|---|---|
| 新建 / 编辑圈 | 双击空白 / 双击圈 |
| 平移画布 | 拖拽空白 |
| 缩放 | 滚轮 |
| 删除选中的圈或线 | `Delete` / `Backspace` |
| 撤销 / 重做 | `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` |
| 回到中心 | `Home` |
| 取消选中 / 退出编辑 | `Esc` |

## 开发

```bash
npm run test     # Vitest，33 条纯逻辑测试
npm run build    # tsc --noEmit + vite build
```

技术栈：React 18、TypeScript、Vite、自研 SVG 画布、Vitest。没有使用商业授权画布内核。

```
src/
  ai/          # 设置、OpenAI 兼容客户端、提示词、输出校验
  canvas/      # 画布、节点、连线、手绘路径
  core/        # 几何、图结构、相似度、建议、存储、撤销
  ui/          # 顶栏、AI 卡片、对话、设置、帮助
  styles/      # base.css / ui.css
```

## Roadmap

- [x] 本地启发式 AI + 自带 Key 接真实模型
- [x] JSON 导出 / 导入、相机与聊天持久化
- [ ] 流式输出
- [ ] 快照与回看
- [ ] Tauri 桌面壳（macOS / Windows）
- [ ] 鸿蒙 PC 适配与 PWA 打磨
- [ ] 可选的多画布

## Contributing

见 [CONTRIBUTING.md](CONTRIBUTING.md)。欢迎提 issue 和 PR，但请保持“低打扰、不催决定”的产品边界。

## License

[MIT](LICENSE)

---

## English (short)

Design Your Life is an open-source, hand-drawn infinite canvas for thinking
about life directions. Draw circles, connect ideas, and let an AI “mirror”
suggest possible connections without making decisions for you.

**Bring your own key.** The app has no backend. Open the ⚙ settings, choose any
OpenAI-compatible provider, and enter your Base URL, model, and API key. The key
stays in your browser's `localStorage` and requests go directly to the provider.
Without a key, a local heuristic fallback works fully offline.

```bash
npm install
npm run dev   # http://localhost:5200
npm run test
npm run build
```

No progress bars, no scores, no “you must decide now”. MIT licensed.
