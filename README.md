<p align="center">
  <img src="web/icon.svg" width="66" alt="日序的三色阶梯图标">
</p>
<h1 align="center">日序 · RiXu</h1>
<p align="center">主屏专心做事，副屏留给下一步。</p>
<p align="center">A quiet task board for a second screen. One local Markdown file per task.</p>

<p align="center">
  <strong><a href="https://github.com/courage729/RiXu/releases/download/v1.2.0/RiXu-1.2.0-macOS-arm64.dmg">下载 Mac 版 · v1.2.0</a></strong>　·　<a href="https://github.com/courage729/RiXu/releases/tag/v1.2.0">版本说明与校验文件</a>
</p>
<p align="center">Apple 芯片 · macOS 13 及以上 · 测试版尚未通过 Apple 公证</p>
<p align="center">
  <a href="#start">安装说明</a> · <a href="#demo">离线演示</a> · <a href="#desktop">桌面快捷键</a> · <a href="#data">数据与备份</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/night.png">
  <img src="docs/day.png" alt="日序示例看板，三色阶梯依次放置想法、正在做的事和需要重点跟进的事">
</picture>

日序把想法、手头的事和需要跟进的事放在三栏里。完成一条，卡片就收进归档，在底部的热力图里留下一个色块。所有事项都可以用普通文本编辑器打开。

<a id="start"></a>
## 安装 Mac 版

适用于 **Apple 芯片（M 系列）和 macOS 13 或更新系统**。应用自带运行环境，离线可用，无需安装 Python、Node.js 或启动服务器。

1. 在 [GitHub Releases](https://github.com/courage729/RiXu/releases/tag/v1.2.0) 的 **Assets** 里选择 `RiXu-1.2.0-macOS-arm64.dmg`。`Source code` 是源码。
2. 打开 DMG，把 **RiXu** 拖到右侧的「应用程序」。拷贝完成后推出磁盘映像。
3. 从「应用程序」打开 **RiXu**。选择「从空白开始」或「挑几条示例」。只有选中的示例才会写入本机，不会生成虚构的完成记录。

> 这个测试包使用本地临时签名，未使用 Developer ID 签名，未经 Apple 公证。macOS 可能拦截从互联网下载的应用。请核对来源并参阅 [Apple 关于安全打开 Mac 应用的说明](https://support.apple.com/zh-cn/102445)。不确定时可先体验离线演示。

## 记下第一件事

| 想做的事 | 操作 |
| --- | --- |
| 连续记几件事 | 在栏底按回车逐条录入，点到框外也会保存 |
| 标记优先级 | 点小旗，或输入「紧急：下周一上午十点送印」 |
| 调整栏目 | 双击栏目标题改名，拖动卡片调整顺序 |
| 查看和完成 | 单击打开详情。勾完分项并收起即可归档，勾外框或双击卡片会同时完成剩余分项 |
| 查找旧记录 | ⌘ K 或 Ctrl + K 搜索标题、分项和备注，结果包含归档 |
| 留意截止日期 | 默认在到期前一天的 9、14、17 点轻抖，可在偏好设置调整 |
| 临时遮挡 | 点击划线眼睛，用飘雪或泡泡遮住当前窗口。按 Esc 返回 |
| 调整外观 | 点击滑杆选择日光、暮色、夜色或自动切换。可选橘猫、小狗、白兔，也可隐藏 |

日期和优先级按本机规则解析，不需要模型、密钥或付费服务。推荐使用「今天」「明天」「下周一」「3天后」一类明确表达。时间提醒仅在看板运行时生效。

<a id="desktop"></a>
## 桌面快捷键与副屏

MacBook 外接屏幕并开启扩展显示时，看板优先在内置屏幕全屏展示。只有一块屏幕时使用普通窗口。拔掉外接屏幕后，如需在单屏继续使用，可点击程序坞里的 RiXu。希望每次登录自动打开，可以在应用菜单中勾选「登录时打开」，再次点击即可关闭。

- **⌥ 空格** 在主屏录入，⌘ 1、⌘ 2、⌘ 3 选择栏目，回车保存，Esc 取消。
- **⌃ ⌥ P** 切换隐私画面。若快捷键被占用，可在「偏好设置」查看实际按键，也可用「窗口」菜单操作。
- **⌃ ⌘ F** 进入或退出全屏。**⌘ Q** 退出应用。

<a id="data"></a>
## 数据与备份

在右上角打开「本地文件」，点「打开」即可在访达查看原文件。桌面版保存在 `~/Library/Application Support/RiXu/Board/`，升级时可直接替换应用。卸载时移走应用即可，数据文件夹会保留。

| 位置 | 内容 |
| --- | --- |
| `事项/` | 每条事项一个 UTF-8 Markdown 文件，保留完成时间、顺序、分项和备注 |
| `回收站/` | 删除时移入的原文件 |
| `备份/` | 每天首次修改已有数据前保存快照，桌面版按日期建文件夹，网页版使用 ZIP |

- 迁移前先退出应用，复制整个数据文件夹。也可以用「导出全部 Markdown」生成汇总文件，再通过「导入看板 Markdown」选择需要的事项。
- 从早期网页版迁移时可用上述导出与导入。桌面版不自动读取旧目录。外部编辑时请保留文件头、编号及二级标题。遇到版本冲突，可先导出当前页，再重新读取磁盘内容。
- 栏目显示名与外观偏好由当前浏览器或桌面端单独保存。隐私画面只遮挡当前窗口。Markdown 与备份均为明文，请勿把数据目录、导出文件或真实工作截图提交到仓库。

<a id="demo"></a>
## 用一场摄影展试试

[下载并解压源码](https://github.com/courage729/RiXu/archive/refs/tags/v1.2.0.zip)，双击其中的 `demo.html` 即可体验。演示页自带 15 条虚构待办和 48 条归档，断网也能打开。**刷新即复原**，无须注册或安装依赖。

1. 打开「为摄影展选出十二张照片」，勾选分项，再写一行备注。
2. 点击栏底的 **＋**，输入「明天下午三点去看展」。核对日期后回车。点识别结果旁的 × 可以保留原文。
3. 拖动卡片换栏，双击卡片完成。点底部色块找回当天归档。

<details>
<summary>展开查看分项和夜间效果</summary>

![事项详情，包含四个分项、备注和截止日期](docs/detail.png)

![夜间配色与正在睡觉的小狗](docs/night.png)

</details>

## 可选的网页版

有 Python 3.9 或更高版本时，可以在解压后的源码根目录运行 `python3 board.py --open`。macOS 也可以在同一目录执行 `sh Open.command`。服务只在 [本机](http://127.0.0.1:18746/) 运行，关闭终端或按 Control + C 停止。默认目录为 `~/.rixu-board`，可用 `--data-dir` 指定项目目录外的专用文件夹。

## 开发与验证

在源码目录执行以下命令。开发桌面版需要 Node.js 与 npm，首次下载 Electron 需要联网。桌面版可独立运行。

```sh
cd desktop
npm install
npm start
```

修改 `web/` 后，运行以下命令重新生成单文件演示并执行检查。测试使用临时数据。

```sh
python3 tools/build_demo.py
python3 -B -m unittest discover -s tests
node tests/interpret.cjs
node tests/screen.cjs
node tests/store.cjs
```

演示数据集中在 [web/examples.js](web/examples.js)。[tools/build_demo.py](tools/build_demo.py) 只内联网页源文件，不读取事项或备份。图标相关声明见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。

### 为 Apple 芯片构建安装包

仅构建者需要以下工具。在装有 Xcode 命令行工具的 Apple 芯片 Mac 上，先完成上述 `npm install`。在项目根目录使用 Python 3.10 或更新版本运行以下命令，选择一个尚未使用的输出目录。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install dmgbuild==1.6.7
.venv/bin/python tools/package_macos.py --out dist
```

脚本检查 Electron 版本、签名和架构，按文件清单打包，生成本地临时签名的 `RiXu.app`、DMG 与 SHA-256 校验文件。只构建应用时可以加 `--app-only`，无需安装 dmgbuild。Electron 和 Chromium 许可文件位于应用的 `Contents/Resources/`。脚本不进行在线公证或上传。
