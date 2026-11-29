# Dongdong's Blog

个人博客，基于 Astro、TypeScript 与 Bun 构建，部署在 Cloudflare Workers Static Assets。

## Setup

Install Bun, then install the dependencies:

```bash
bun install
```

## Get Started

Start the dev server:

```bash
bun run dev
```

Build the website for production:

```bash
bun run build
```

Preview the production build locally:

```bash
bun run preview
```

## Cloudflare 部署

项目使用 Cloudflare Workers Static Assets 部署，构建产物为 `doc_build/`。

正式域名为 [blog.namedlxd.top](https://blog.namedlxd.top/)。本地部署前需要配置 Wrangler：

```bash
bunx wrangler login
bun run build
bunx wrangler deploy
```

站点地址已写入项目配置。首次部署时，Wrangler 会根据 `wrangler.toml` 为 `blog.namedlxd.top` 创建 Custom Domain；该域名需要已添加到当前 Cloudflare 账户的 zone 中。

GitHub Actions 部署需要配置 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID` 两个仓库 secrets。
