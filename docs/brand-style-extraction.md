# Brand Style Extraction

## 目标

`brand-style.json` 是官网生成前的内部设计输入，用来记录项目已有视觉 DNA。它不替代模板线程，也不把证据展示到官网前台。

## 输入优先级

1. `projects.json` 或 README 里的线上 URL：仅当 URL 是 `http/https` 时，用 Playwright 读取页面 computed styles。
2. 本地截图和品牌图：扫描 `public`、`assets`、`screenshots`、`docs/images`、logo、favicon、icon。
3. 本地样式文件：用 PostCSS + safe parser 解析 CSS / SCSS / HTML style 中的颜色和 CSS 变量。
4. Tailwind 配置：读取 `tailwind.config.*` 中的 theme color 和 radius 信号。
5. 组件代码：从 `className`、button、card、grid、dashboard 等词提取组件气质，不直接编造颜色。

## 使用的开源能力

| 能力 | 用途 |
|---|---|
| Playwright | 有线上 URL 时打开页面并读取 computed styles |
| PostCSS / postcss-safe-parser | 解析 CSS 颜色变量、按钮、卡片、边框、背景等声明 |
| sharp | 从截图、logo、favicon 中提取主色 |
| node-vibrant | 对图片做调色板辅助提取 |

## 输出位置

- `dist/profile/brand-style.json`
- `dist/<project>/brand-style.json`

## 字段说明

| 字段 | 说明 |
|---|---|
| `sourceType` | `url` / `screenshot` / `css` / `mixed` |
| `primaryColor` | 证据最强的主品牌色；证据不足时留空 |
| `secondaryColor` | 辅助色 |
| `accentColor` | 强调色 |
| `backgroundColor` | 页面背景倾向 |
| `surfaceColor` | 卡片或面板底色 |
| `textColor` | 主文字色 |
| `mutedColor` | 弱化文字或次级线条色 |
| `borderColor` | 边框色 |
| `radiusScale` | `sharp` / `medium` / `soft` / `unknown` |
| `typographyMood` | 字体气质，如 `clean sans` |
| `layoutDensity` | 信息密度，如 `dashboard-dense` |
| `componentStyle` | 组件气质，如 `button-led, card-based` |
| `visualMood` | 项目视觉气质，如 `clay, court sport, operational` |
| `confidence` | `low` / `medium` / `high` |
| `evidence` | 仅供生成器内部使用的证据列表 |

## 低置信度规则

如果没有明显 URL、截图、CSS 变量、Tailwind theme 或品牌图，不强行补默认品牌色，`confidence` 标为 `low`，并在 evidence 里记录“品牌资产不足，未编造品牌色”。
