# Antigravity 简体中文社区包

给 Google Antigravity 桌面版添加简体中文界面。本包基于社区插件 antigravity-codex-theme 1.5.8 整理，包含翻译词典、运行代码和安装工具。上游代码和词典取自固定提交 `559dcfd8c9c6fbe0d1e196335896648d623f10aa`。上游作者为 Antigravity Codex Theme Contributors，原始 MIT 许可证随包附带。[上游项目与源码](https://github.com/nkjDSLcvanv/antigravity-codex-theme/tree/559dcfd8c9c6fbe0d1e196335896648d623f10aa)

## 下载安装

1. 先装好 [Antigravity 桌面版](https://antigravity.google/download) 和 [Node.js](https://nodejs.org/) 22.13.0 或以上版本。本包以 macOS 上实际安装的 Antigravity 2.38.0 和汉化插件 1.5.8 为基础。
2. 打开 [GitHub 发布页](https://github.com/ugcfymm/antigravity-zh-cn/releases/latest)，从 **Assets（附件）** 下载名称类似 `antigravity-zh-cn-v1.6.0.zip` 的附件并解压。
3. 打开终端，进入解压后能看到 `install.mjs` 的文件夹。macOS 上可在终端输入 `cd` 和一个空格，把文件夹从访达拖进终端，再按回车。运行 `node -v` 确认 Node.js 版本。
4. 运行以下命令安装。已有同一插件的用户可以使用相同命令升级，安装程序会沿用已有个人配置。

   ```sh
   node install.mjs install
   ```

   只想启用汉化时，使用 `node install.mjs install --only i18n`。
5. 保存 Antigravity 中正在进行的工作，完全退出后重新打开。在 macOS 上可用 `⌘Q` 退出。看到「设置」和「新建对话」等中文界面文字，即可确认汉化生效。

插件通过本机调试接口作用于桌面窗口，并注册用户级后台服务。

## 检查和卸载

如果界面仍显示英文，在解压目录运行诊断。

```sh
node install.mjs doctor
```

如果输出显示 `missing_opt_in_flag`，保存工作后，用下面的命令重新启动 Antigravity。重新打开后可运行 `node install.mjs verify` 检查汉化是否已加载。

```sh
node install.mjs relaunch
```

需要恢复英文时，在同一目录运行卸载命令，再退出并重新打开 Antigravity。

```sh
node install.mjs uninstall
```

## 外观和更新

新安装附带日间纯白、夜间纯黑外观，按电脑本地时间在 07:00 和 19:00 切换。已有插件的用户会保留自己的 `user/` 文件。

从 v1.6.0 起，后台服务启动时会检查本仓库的 GitHub Releases，运行期间每 6 小时再次检查。打开「系统设置 → Codex 主题 → 版本与更新」可以查看状态、手动检查或安装新版。打开「自动安装新版」后，符合条件的正式版会自动安装。更新前会校验核心文件并备份旧版本，个人配置保持原样。

从此前发布的版本或上游原版迁移时，请先下载 v1.6.0 并运行一次安装命令。自动更新同步核心文件，若发行说明要求更新安装器或模板，请解压新版 ZIP 手动安装。

## 打包和发布新版本

1. 将 `package.json` 的版本号改为本次发布版本。在源码目录运行 `node install.mjs build-manifest`，再运行 `npm run check` 和 `npm test`。将文件清单和代码一起提交到 GitHub。
2. 从该提交打包。把下列示例中的 `v1.6.1` 换成实际版本号。`git archive` 只收录提交里的文件。

   ```sh
   git archive --format=zip --prefix=antigravity-zh-cn/ -o ../antigravity-zh-cn-v1.6.1.zip HEAD
   ```

3. 在仓库打开 **Releases → Draft a new release**。创建同名版本标签，将目标指向打包时使用的提交，填写标题和更新说明，然后上传 ZIP。确认附件出现后，点击 **Publish release**。[GitHub 发布文档](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
4. 从发布页的 **Assets** 下载一次 ZIP，检查能否解压，以及包内是否包含 `README.md`、`LICENSE`、`install.mjs`、`core/` 和 `user/`。把发布页链接发给需要安装的人。

## 项目来源

克隆对应的上游仓库可使用 `git clone https://github.com/nkjDSLcvanv/antigravity-codex-theme.git`。完整贡献者名单和早期参考项目见[上游致谢](https://github.com/nkjDSLcvanv/antigravity-codex-theme/blob/559dcfd8c9c6fbe0d1e196335896648d623f10aa/README.md#致谢与协议)。
