# InfoPulse · 信息脉搏

[打开阅读器](https://curry-27.github.io/infopulse-pwa/) · [大一专栏](https://curry-27.github.io/infopulse-pwa/#freshman)

手机与电脑共用同一份线上阅读索引。iPhone 首次用 Safari 联网打开，可通过分享菜单添加到主屏幕。更新后若仍看到旧页，请关闭后重新打开。

新闻在页面内阅读。带 EN 标记的文章按原文显示，点击「翻译成中文」才会加载本篇译文，切换或重开后恢复英文。机器译文仅供参考。首次查看译文需要联网。离线时只能读取本机已保存的内容。旧版仅有标题的收藏保留在收藏夹。

## 更新与隐私

GitHub Actions 每小时第 17、47 分钟尝试采集。非默认源约四小时轮换。调度可能延迟。前台约五分钟检查一次索引，手动刷新读取当前已发布的数据。断网读缓存，恢复网络后自动重试。

订阅、收藏、规则和历史由每台设备单独保存，不上传到 GitHub。部分公开页面由浏览器直接向对应网站读取并在本机缓存，访问能力取决于网络和来源的跨域设置。未能取得正文的条目不进入阅读列表。自定义订阅需要 HTTPS、跨域许可和正文内容。

## 构建

定时任务运行 scripts/collect.cjs 生成标题目录，再用 scripts/build_articles.py 更新公告和英文译文。翻译使用 Argos Translate 英译中 1.9，基于 Jörg Tiedemann 和 Santhosh Thottingal 的 OPUS-MT 模型（CC BY 4.0）。模型仅在构建环境使用。scripts/dispatches.json 存放按来源网址对应的自编报道。scripts/edition.cjs 生成正文索引及单篇译文文件。代码发布也会运行该步骤，使用仓库内的初始数据。
