# Antigravity 简体中文社区包

给 Google Antigravity 桌面版添加简体中文界面。本包基于社区插件 antigravity-codex-theme 1.4.3 整理，包含翻译词典、运行代码和安装工具。上游代码和词典取自固定提交 `dc11c2b497392cf79f76a577f34d2a6efd7596b0`。上游作者为 Antigravity Codex Theme Contributors，原始 MIT 许可证随包附带。[上游项目与源码](https://github.com/nkjDSLcvanv/antigravity-codex-theme/tree/dc11c2b497392cf79f76a577f34d2a6efd7596b0)

## 安装

先安装 Antigravity 桌面版和 Node.js 22.13.0 或以上版本。此版本的汉化曾在 macOS 上的 Antigravity 2.35.2 验证。解压 ZIP，在包含本说明和 `install.mjs` 的文件夹里打开终端。

首次安装时运行以下命令，启用汉化。其余组件随包安装，之后可以在「系统设置 → Codex 主题」中按需开启。

```sh
node install.mjs install --only i18n
```

如果已经安装过这个插件，希望保留当前功能开关，改用以下命令。

```sh
node install.mjs install
```

插件通过本机调试接口作用于桌面窗口，并注册用户级后台服务。保存正在进行的工作，退出并重新打开 Antigravity，然后查看「设置」「新建对话」等文字。

## 检查和卸载

在解压后的目录运行诊断。如果输出显示 `missing_opt_in_flag`，保存工作后运行第二条命令，让应用以插件需要的参数重启。

```sh
node install.mjs doctor
node install.mjs relaunch
```

需要卸载时，在同一目录运行以下命令，然后重新打开 Antigravity。

```sh
node install.mjs uninstall
```

## 项目来源

克隆对应的上游仓库可使用 `git clone https://github.com/nkjDSLcvanv/antigravity-codex-theme.git`。完整贡献者名单和早期参考项目见[上游致谢](https://github.com/nkjDSLcvanv/antigravity-codex-theme/blob/dc11c2b497392cf79f76a577f34d2a6efd7596b0/README.md#致谢与协议)。
