<div align="center">

# ShutterSplit

**把两张图装进一个网页，发给别人就能拖动对比。**

[**在线使用**](https://kkm6744.github.io/shutter-split/?lang=zh) · [下载离线版](https://github.com/kkm6744/shutter-split/releases/latest/download/ShutterSplit.html) · [下载交互样例](https://github.com/kkm6744/shutter-split/releases/latest/download/camera.html) · [English](README.md)

[![同一台相机从灰模切换到橙色成品，动图由本工具导出](media/demo.gif)](https://kkm6744.github.io/shutter-split/?lang=zh)

</div>

想让同事看镜头边缘的一小圈改动？[打开相机样图](https://kkm6744.github.io/shutter-split/?lang=zh)，连点两次「＋」，把那一圈拖到画面中间，导出 HTML。对方在手机浏览器里打开文件，看到的就是你选好的 4 倍特写。点「400%」可以退回全图。

[下载这个特写样例](https://github.com/kkm6744/shutter-split/releases/latest/download/camera-detail.html)就能断网试。文件里保留了两张完整的对齐图。

**只发镜头这块区域**　勾选「仅导出当前可见区域」，在画面中拖动取景，再导出 HTML、GIF 或 PNG。未放大时会自动放大到 2 倍。边缘不足一个像素的部分向内取整，导出区会显示实际尺寸。缩回 100% 后下载按钮会停用，直到你重新放大或取消勾选。

[下载裁切后的交互样例](https://github.com/kkm6744/shutter-split/releases/latest/download/camera-crop.html) · [看局部动图](media/lens.gif)

## 做一次对比

1. 一起拖入两张 PNG、JPEG 或 WebP，也可以连续粘贴两次。点缩略图可以单独替换一张，点名称可以修改标签。
2. 以 A 图为画布，为 B 图选择完整显示、居中裁切或拉伸。
3. 拖动分隔线，或者切到「差异」并把容差调到 0。只要对齐后某个像素的任一 RGB 通道差值大于容差，该像素就会标成橙色。用较高的容差可以忽略部分压缩噪点。
4. 放大后拖动图片可同步平移，拖手柄可移动分隔线。最高放大 8 倍。

| 导出 | 适合的场景 |
| --- | --- |
| **HTML** | 让对方自己拖动、缩放、检查差异。两张对齐图和查看器都包含在一个文件中。 |
| **GIF** | 发帖或放进 README。分隔线自动往返，共 88 帧，最长边 900 像素。 |
| **PNG** | 输出当前的分屏、叠加或差异图。默认保留整个画布，勾选局部导出时仅保存取景范围。 |

![桌面编辑器](media/editor.jpg)

按 **← / →** 微调，按住 **Shift** 加大步长。**空格** 播放或暂停，**F** 放大查看，**Esc** 返回。

## 分享前请留意

图片在浏览器本地处理。编辑器没有上传接口、统计脚本或在线依赖。离线版下载后可直接双击打开。导出时从画布重新编码，不复制输入文件名和原有元数据。

**默认导出的网页包含两张完整的对齐图。** 勾选局部导出后，会先裁切对齐图再编码。HTML 和 GIF 仍会展示裁切范围内的两边内容，分隔线和叠加不能用来遮盖隐私。请先检查两张图及标签，再决定是否分享。打开 HTML 需要浏览器允许 JavaScript。

单张图片最大 30 MiB、4000 万像素。工作画布以 A 图为准，最长边 2560 像素。透明区域铺深灰色底，动态输入取单帧。差异图比较的是经过适配、缩放后的显示颜色。交互文件内嵌两张 PNG，大图导出后可能占用数十 MB。

## 本地开发

直接打开 [docs/index.html](docs/index.html) 即可使用。若要修改源码，请安装 Node.js 20 或更高版本和 npm。

```sh
npm ci
npm test
npm run build
npm run browser-test
npm start
```

访问[本地编辑器](http://127.0.0.1:4173/)。浏览器测试默认使用 Chrome，也可以通过 `CHROME_PATH` 指定 Chromium。示例相机为专门制作的原创三维模型，两张图使用同一机位和不同材质。

[MIT 许可证](LICENSE) · [贡献说明](CONTRIBUTING.md) · [反馈问题](https://github.com/kkm6744/shutter-split/issues/new)
