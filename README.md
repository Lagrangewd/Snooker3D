# 斯诺克 3D

解压后，用 Chrome 或 Edge 打开 **[outputs/Snooker3D.html](outputs/Snooker3D.html)** 即可开球。游戏、电脑对手和背景图都在这个文件里，可以断网运行，无需安装或启动服务器。只想玩游戏时，单独复制这个 HTML 文件就够了。

## 选择玩法

点击左上角的模式名称，选好后点击「开始新局」。

| 模式 | 玩法 |
| --- | --- |
| 人机对战 | 与本机电脑对手轮流击球，可选新手、标准、高手 |
| 单人练习 | 可选开球、蛇彩、清彩三种球型 |
| 同屏双人 | 两人在同一台设备上轮流操作 |

## 打出第一杆

1. 在球桌上点击或拖动瞄准，用左右方向键微调。
2. 拖动力度条后点击「击球」，也可以按住空格蓄力、松开击球。
3. 按 **V** 切换视角，**A** 切换辅助线，**T** 预判走位，**Z** 查看袋口。

## 从源码构建

在项目根目录使用 Node.js 运行以下命令，无需安装第三方依赖。构建会更新 `outputs/Snooker3D.html`。

```sh
node work/build.cjs
```

## 运行测试

```sh
node work/test.cjs
node work/controls.cjs
node work/cue-test.cjs
node work/cushion-test.cjs
node work/pocket-test.cjs
node work/table-mesh-test.cjs
```

## 开源许可

本项目采用 [MIT 许可证](LICENSE)。背景图由 OpenAI 图像工具生成，原始提示词见 [art-prompt.txt](work/art-prompt.txt)。
