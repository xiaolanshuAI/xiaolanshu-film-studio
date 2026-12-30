# 小蓝书 · 三机影像工作台

一套中文视频项目工作台。将策划、编剧、镜头生成、剪辑、复核和归档拆成任务节点，三台设备可查看同一份分工、交付记录和完成进度。

![示例项目封面](public/sea.webp)

## 工作流程

| 设备 | 初始分工 |
| --- | --- |
| Mac mini | 制作简报、项目调度、版本归档 |
| MacBook Air | 剧本与分镜、交付审核 |
| ROG | 本地生成、剪辑与声音 |

每个节点都能指定执行和审核设备。打开「设备设置」后，为当前浏览器选择身份。手机可用控制台身份。设备身份用来标注操作来源，网页活跃状态只表示最近收到页面心跳。

- 在「项目库」创建空白项目、三机视频项目或文字演练。
- 在「任务节点」按状态、设备、模型、节点编号或本地任务编号检索。前置节点通过审核后，后续节点才可开始。
- 在「工作流与指令」复制 Seedance 提示词，或为本地 LTX、MiniMax H3 选择 ComfyUI 的 API 格式 JSON，指定文本输入并下载修改后的副本。
- 在本机完成制作，回到节点提交文件或共享路径。支持审核通过、退回修改、标注阻塞和交接记录导出。
- 在「技能库」管理模板、版本和技能包。模板中的本机技能需自行安装。网站不会自动安装模型、启动渲染或控制电脑。

## 本地运行

使用 Node.js 22.13 或更新版本和 npm。在仓库根目录安装依赖，先构建以生成本地 Wrangler 配置。

```sh
npm ci
npm run build
```

首次运行时在本地 D1 数据库执行建表脚本。已有表的数据库请跳过这一步。

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_loose_colonel_america.sql
npm run dev
```

在浏览器访问 [本地工作台](http://localhost:5173)。首次打开会生成演示项目。分镜预览按镜头时长播放静态参考图。

## 多设备部署

三台设备需访问同一个受保护的服务实例，使用同一套 D1 数据库和 R2 存储。每台电脑单独运行本地实例时，数据各自独立。前台页面每 8 秒检查一次更新，重新切回页面时也会刷新。

- 使用私有访问网关保护整个站点及所有 API。设备选择器不提供身份认证，允许访问实例的人可以读写该实例的项目和附件。请勿直接把开发服务器或未设鉴权的接口暴露到公网。
- 在自己的环境配置 D1 绑定 `DB` 与 R2 绑定 `BUCKET`。托管时使用自己的项目标识。源码不附带已部署站点标识、账户凭据、实际任务库或用户附件。
- 单个上传文件上限为 30 MB。大体积视频可在交付说明中记录受控共享路径。不要提交密钥或包含密钥的工作流。
- 项目导出包含节点和文件引用，附件原件应单独备份。

## 开发

应用使用 React、TypeScript、Vinext 和 Cloudflare Workers。前端入口在 `app/page.tsx`，任务逻辑在 `app/api/studio/route.ts`，附件接口在 `app/api/asset/route.ts`，数据库结构在 `db/schema.ts`。

第三方代码随附其原有许可声明，见 `scripts/vite/sites-vite-plugin.LICENSE` 和 `vendor/shadcn-tailwind-4.13.0.LICENSE.md`。
