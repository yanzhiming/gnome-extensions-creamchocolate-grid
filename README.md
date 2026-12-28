# Cream & Chocolate Grid · 奶油巧克力应用网格

为 GNOME Shell 51 的应用抽屉和文件夹绘制格线，并为图标添加底部阴影。

## 功能

- 应用抽屉、展开的应用文件夹绘制细格线
- 外围格子与中间格子等宽等高，抽屉两侧保留留白
- 鼠标悬浮、按下时整格高亮淡入淡出
- 应用抽屉、文件夹和 Dash 图标可加底部阴影

> 格线与阴影仅在 Shell 主题为 `Cream-Chocolate` 或 `Cream-Chocolate-Dark` 时生效。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| GNOME Shell | 51 |
| Shell 主题 | [Cream & Chocolate](https://cnb.cool/yanzhiming/gnome-themes/creamchocolate)（亮色或暗色） |
| 扩展 | User Themes |
| 工具 | `glib-compile-schemas` |

## 安装

1. 在仓库目录执行 `./install.sh`
2. 重新登录
3. 在 **GNOME 扩展** 中启用 **Cream & Chocolate Grid**
4. 如已启用其他应用网格格线扩展，先停用，避免重复绘制

## 设置

入口：**GNOME 扩展 → Cream & Chocolate Grid → 设置**，或在终端运行：

```bash
gnome-extensions prefs cream-chocolate@yanzhiming.com
```

| 设置 | 范围 / 默认 | 说明 |
| --- | --- | --- |
| 格线延伸长度 | 0–24 px，默认 12 | 格线伸出网格边框的距离 |
| 格线颜色 | 默认跟随主题 | 可自定义颜色与透明度 |
| 显示图标阴影 | 默认开启 | 应用抽屉、文件夹和 Dash 图标的底部阴影 |
| 阴影大小 | 1–12 px，默认 4 | 阴影的模糊半径 |
| 阴影颜色 | 默认黑色（40% 透明度） | 可自定义颜色与透明度 |

各项均可单独恢复默认值，修改后立即生效。

## 许可

项目采用 MITNC-1.0（MIT + NO CLAUDE License）许可，详见 [LICENSE](LICENSE)。
