# Antigravity 简体中文社区包

给 Google Antigravity 桌面版添加简体中文界面。本包基于社区插件 antigravity-codex-theme 1.4.3 整理，包含翻译词典、运行代码和安装工具。上游代码和词典取自固定提交 `dc11c2b497392cf79f76a577f34d2a6efd7596b0`。上游作者为 Antigravity Codex Theme Contributors，原始 MIT 许可证随包附带。[上游项目与源码](https://github.com/nkjDSLcvanv/antigravity-codex-theme/tree/dc11c2b497392cf79f76a577f34d2a6efd7596b0)

## 下载安装

1. 先装好 [Antigravity 桌面版](https://antigravity.google/download) 和 [Node.js](https://nodejs.org/) 22.13.0 或以上版本。此版本的汉化曾在 macOS 上的 Antigravity 2.35.2 验证。
2. 打开 [GitHub 发布页](https://github.com/ugcfymm/antigravity-zh-cn/releases/latest)，从 **Assets（附件）** 下载名称类似 `antigravity-zh-cn-v1.0.0.zip` 的附件并解压。
3. 打开终端，进入解压后能看到 `install.mjs` 的文件夹。macOS 上可在终端输入 `cd` 和一个空格，把文件夹从访达拖进终端，再按回车。运行 `node -v` 确认 Node.js 版本。
4. 首次安装时运行以下命令。其他组件也随包安装，可在「系统设置 → Codex 主题」中按需开启。

   ```sh
   node install.mjs install --only i18n
   ```

   已安装同一插件并想保留原有开关时，使用 `node install.mjs install`。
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

## 打包和发布新版本

1. 在更新后的源码目录运行 `npm run check` 和 `npm test`，确认通过后提交并推送到 GitHub。准备发布的内容应位于同一个提交。
2. 从该提交打包。把下列示例中的 `v1.0.1` 换成实际版本号。`git archive` 只收录提交里的文件。

   ```sh
   git archive --format=zip --prefix=antigravity-zh-cn/ -o ../antigravity-zh-cn-v1.0.1.zip HEAD
   ```

3. 在仓库打开 **Releases → Draft a new release**。创建同名版本标签，将目标指向打包时使用的分支或提交，填写标题和更新说明，然后上传 ZIP。确认附件出现后，点击 **Publish release**。[GitHub 发布文档](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
4. 从发布页的 **Assets** 下载一次 ZIP，检查能否解压，以及包内是否包含 `README.md`、`LICENSE`、`install.mjs`、`core/` 和 `user/`。把发布页链接发给需要安装的人。

## 项目来源

克隆对应的上游仓库可使用 `git clone https://github.com/nkjDSLcvanv/antigravity-codex-theme.git`。完整贡献者名单和早期参考项目见[上游致谢](https://github.com/nkjDSLcvanv/antigravity-codex-theme/blob/dc11c2b497392cf79f76a577f34d2a6efd7596b0/README.md#致谢与协议)。
