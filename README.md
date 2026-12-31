# 音悦歌单 · 个人音乐歌单管理项目

基于 Vue 3 + Vite + Pinia 实现的个人音乐歌单管理系统，数据通过 Pinia 状态管理并自动持久化到浏览器 `localStorage`。

## 功能特性

1. 列表 / 卡片两种形式展示歌曲，包含歌名、歌手、专辑、时长、收藏状态、评分等信息
2. 支持新增歌曲与修改歌曲各项信息
3. 支持单个删除与批量删除歌曲（含删除确认）
4. 支持歌曲收藏状态切换（已收藏 / 未收藏）及「全部歌曲 / 我的收藏」筛选
5. 支持按歌名、歌手、专辑搜索，以及点击星级实时评分
6. 使用 Pinia 状态管理 + 浏览器缓存（`localStorage`）实现持久化数据存储
7. 侧边栏实时统计歌曲总数、已收藏数与总时长，支持一键恢复默认歌单

## 项目启动

```sh
npm install   # 执行一次即可
npm run dev
```

## 项目打包

服务器上不可能上传整个 `my-vue` 文件夹，通过 Vite 工具将项目打包成 `dist` 目录，服务器上传 `dist` 文件夹即可：

```sh
npm run build
```

## 部署线上访问

采用 GitHub + Vercel 实现自动化部署：

- GitHub：线上的代码仓库，保管项目代码
- Vercel：静态网站托管平台（免费服务器），可将打包好的 Vue 应用上传，供外网访问

### 自动化部署步骤

1. 注册 GitHub / Vercel 账号
   - GitHub 注册：访问 `github.com` → Sign up → 通过邮箱注册 GitHub 账号
   - Vercel 注册：访问 `vercel.com` → Login → Continue with GitHub → 输入 GitHub 账号密码登录 Vercel

2. 在 GitHub 上新建远程仓库，将本地 Vue 项目上传到 GitHub 远程仓库
   - 前提：电脑安装 git 工具（分布式版本控制系统）→ 访问 `git-scm.com` → Install for Windows → 下载并安装（一路 Next 即可）
   - a. GitHub 新建远程仓库：Create new repository → 输入仓库名称与项目简介 → 配置仓库为 Private（私有，别人访问不了）或 Public（公开）→ Create repository
   - b. 在本地项目根路径下右击打开 Git Bash 窗口，依次执行以下命令：

```sh
git config --global user.name "填你注册的github用户名"
git config --global user.email "填你注册的github邮箱"
# 上面 2 个命令是 git 工具的全局配置，只需执行一次，后续上传代码无需重复执行
git init
git add .
git commit -m "first commit"
git branch -M main
git remote add origin 你的远程仓库地址
git push -u origin main
```

   以上命令执行完毕后，刷新 GitHub 仓库页面即可看到 `my-vue` 项目。

3. 登录 Vercel → 选择 Import Git Repository（导入 Git 仓库）→ 选择 Vue 框架，打包命令 `npm run build`，输出目录 `dist` → 点击部署。完成后获得在线域名，即可访问项目（Vercel 的线上地址可能被墙，可修改电脑 hosts）。

   > 若 Vercel 要求验证手机号且国内手机号收不到验证码，可改用 GitHub Pages 部署（在仓库 Settings → Pages 中开启，或使用 `gh-pages` 发布 `dist` 目录）。

## 交付内容

- 项目源码：`src/` 目录
- 部署后的在线访问地址（由 GitHub + Vercel / GitHub Pages 生成）
- 功能演示视频
