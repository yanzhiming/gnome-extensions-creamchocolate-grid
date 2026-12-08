# Cream & Chocolate Grid · 奶油巧克力应用网格

为 GNOME Shell 51 的应用抽屉和展开的应用文件夹绘制细格线。外围格子与中间格子等宽、等高，抽屉两侧保留留白。鼠标移入或移出图标时，整格高亮会淡入淡出。

扩展使用 Cream & Chocolate 的亮色和暗色 Shell 样式。安装主题后，在 GNOME 优化中选择 `Cream-Chocolate` 或 `Cream-Chocolate-Dark`。[Cream & Chocolate 主题](https://cnb.cool/yanzhiming/gnome-themes/creamchocolate)

## 安装

需要 GNOME Shell 51、User Themes 扩展以及 `glib-compile-schemas`。

1. 在本仓库执行 `./install.sh`。安装脚本会将扩展和设置架构写入当前用户的扩展目录。
2. 重新登录，在 **GNOME 扩展** 中启用 **Cream & Chocolate Grid**。如已启用 Chisel Grid，先停用它，避免重复绘制。

## 设置

在 **GNOME 扩展 → Cream & Chocolate Grid → 设置** 中调整格线。也可以在终端运行 `gnome-extensions prefs cream-chocolate@local`。

- **格线延伸长度**可设为 0–24 像素，默认 8 像素。
- **格线颜色**默认跟随主题，也可自定义颜色和透明度。

两项都可以单独恢复默认值，修改后立即生效。

格线绘制沿用 Chisel Grid 根据图标位置绘制的方式。项目采用 GPL-3.0-or-later 许可。[许可全文](LICENSE)
