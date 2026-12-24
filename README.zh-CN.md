# tego-verify

[English](README.md) | 简体中文

tego-verify 是 [tego](https://github.com/Debcharon/tego/blob/master/README_CN.md) 的可选访客验证页。访客在 Telegram 内完成 Cloudflare Turnstile 或 hCaptcha 验证后，即可给管理员发消息。只需公开验证页，机器人无需开放公网端口。

## 1. 创建验证页

[![使用 Vercel 部署](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FDebcharon%2Ftego-verify)

点击按钮新建 Vercel 项目，或打开已有项目。确定正式域名（例如 `verify.example.com`），在所选验证码服务中为该域名申请站点密钥和私钥。

运行一次以下命令，生成并保存签名密钥（64 个十六进制字符）。验证页和机器人共用同一密钥。

```sh
openssl rand -hex 32
```

## 2. 配置 Vercel

在项目的 **Production** 环境中设置以下变量。

| 变量 | 填写内容 |
| --- | --- |
| `VERIFY_HOSTNAME` | 仅填域名，如 `verify.example.com`，不含协议、端口或路径 |
| `VERIFY_SIGNING_KEY` | 上一步生成的签名密钥 |

选择**一种**验证码服务，按对应列设置变量。

| 配置项 | Turnstile（默认） | hCaptcha |
| --- | --- | --- |
| `CAPTCHA_PROVIDER` 的值 | `turnstile` | `hcaptcha` |
| 站点密钥变量 | `TURNSTILE_SITE_KEY` | `HCAPTCHA_SITE_KEY` |
| 私钥变量 | `TURNSTILE_SECRET_KEY` | `HCAPTCHA_SECRET_KEY` |

保存后**重新部署**。打开验证页域名下的 `/api/config`，应能看到所选服务和公开站点密钥。若返回 503，请检查上述变量并重新部署。

机器人 Token 只放在机器人端。请勿将签名密钥或验证码私钥提交到 Git，或放入 `NEXT_PUBLIC_*` 变量。

## 3. 连接机器人

在 tego 的运行环境中设置以下变量。使用 Docker Compose 时，编辑机器人的 `.env`。

```dotenv
VERIFY_URL=https://verify.example.com
VERIFY_SIGNING_KEY=replace_with_the_same_key_as_vercel
```

将示例地址替换为验证页的完整 HTTPS 地址，不带查询参数或片段。签名密钥使用第 1 步保存的值。重启机器人，使用 Compose 时运行 `docker compose up -d`。

## 4. 测试收发

1. 用尚未验证的非管理员账号给机器人发一条私信，点击机器人发来的验证按钮。
2. 完成并提交验证。链接过期时，回到聊天发送 `/start`。
3. 等机器人确认验证成功后，**重新发送原消息**，检查管理员是否收到转发。

## 本地开发

参照 `.env.example` 创建 `.env.local`，运行 `pnpm install` 和 `pnpm dev`。用 `pnpm test`、`pnpm typecheck` 和 `pnpm build` 检查改动。
