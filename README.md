# YFSP → 豆瓣 Chrome 插件

扫描爱壹帆国际版（**yfsp.tv** / **iyf.tv**）页面上所有的影片，列出名称和海报，每一项都带一个跳转到豆瓣搜索的按钮。

## 功能

- ✅ 一键扫描当前页面上的所有影片（包含分页列表、首页推荐、搜索结果等）。
- ✅ 列表显示**海报缩略图、片名、类型/集数/评分**。
- ✅ 每条记录都有一个 **「豆瓣」** 按钮，点击在新标签页打开豆瓣搜索页。
- ✅ 点击片名直接跳到 yfsp.tv 上的播放页。
- ✅ 顶部搜索框，可在结果中实时过滤。
- ✅ 支持简体/繁体（直接用 yfsp.tv 当前页面文本）。

## 安装方法（开发者模式加载）

1. 把 `yfsp-douban-extension` 文件夹解压到本地（如果是 zip 的话）。
2. 打开 Chrome（或 Edge / Brave 等基于 Chromium 的浏览器），访问：
   ```
   chrome://extensions
   ```
3. 右上角打开 **「开发者模式 / Developer mode」** 开关。
4. 点击 **「加载已解压的扩展程序 / Load unpacked」**，选择 `yfsp-douban-extension` 文件夹。
5. 插件出现在工具栏。建议固定（点击拼图图标 → 选中本插件后点图钉）。

## 使用方法

1. 在 Chrome 中打开任意 yfsp.tv 页面，例如：
   - `https://www.yfsp.tv/list/movie`
   - `https://www.yfsp.tv/search?keyword=...`
   - 任何分类、筛选页面。
2. 点击工具栏上的插件图标。
3. 弹出窗口会自动扫描并显示当前页面上的所有影片。
4. 点击任意行的 **「豆瓣」** 按钮，新标签页打开该影片在豆瓣的搜索结果。
5. 如果页面内容动态变化（比如滚动加载了更多影片、或切换了分页），点击右上角 **「↻ 重新扫描」** 即可刷新列表。

## 文件结构

```
yfsp-douban-extension/
├── manifest.json     # 扩展清单（Manifest V3）
├── content.js        # 注入到页面里的扫描脚本
├── popup.html        # 弹窗 UI
├── popup.css         # 弹窗样式
├── popup.js          # 弹窗逻辑
├── icons/            # 16/32/48/128 各尺寸图标
└── README.md         # 你正在看的这个文件
```

## 工作原理

- **content.js** 注入到 yfsp.tv 页面后，等候来自弹窗的扫描请求。
- 当用户点击插件图标，**popup.js** 通过 `chrome.tabs.sendMessage` 向当前标签页的 content script 发起 `YFSP_SCAN` 请求。
- content script 用 CSS 选择器 `.v-c, app-video-teaser, .video-item` 找到所有影片卡片，从每个卡片里提取：
  - 片名（来自 `<a title="...">` 属性）
  - 链接（`<a href="/play/...">`）
  - 海报（`<img class="poster">`）
  - 类型、集数、评分（如果有的话）
- 每条记录的「豆瓣」按钮链接到：
  ```
  https://search.douban.com/movie/subject_search?search_text=<encoded title>
  ```

## 隐私

- 本插件**只在 yfsp.tv / iyf.tv 域名下读取页面**（参见 manifest 中的 `host_permissions`）。
- **不收集、不上传任何数据**，所有处理都在你本地浏览器内完成。
- 没有后台服务、没有外部 API 调用（点击「豆瓣」按钮才会跳转到 douban.com，这是浏览器普通的导航行为）。
