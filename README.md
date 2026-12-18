# 太阳系漫游 · Solar Atlas

一款可点击的太阳系动态壁纸。点进地球看夜色中的城市，沿土星环转过一个角度，或者在日全食的「生光」时刻停下来，看第一束阳光从月缘露出。

**[在线体验](https://song884444.github.io/solar-atlas/)**　·　**[下载 Windows 桌面版](https://github.com/song884444/solar-atlas/releases/latest/download/solar-atlas-windows-x64.zip)**　·　[下载离线网页版](https://github.com/song884444/solar-atlas/releases/latest/download/solar-atlas.html)　·　[所有发布文件](https://github.com/song884444/solar-atlas/releases/latest)

[![太阳系漫游全景，太阳、八大行星和月球围绕星空中的轨道分布](docs/screenshots/solar-system.jpg)](https://song884444.github.io/solar-atlas/)

## 选择版本

| 用途 | 入口 | 使用方法 |
| --- | --- | --- |
| 在浏览器里体验 | [在线版](https://song884444.github.io/solar-atlas/) | 用支持 WebGL 2 的现代浏览器打开，首次加载约 11 MB 的图片 |
| 设置为 Windows 动态壁纸 | [桌面便携包 · x64](https://github.com/song884444/solar-atlas/releases/latest/download/solar-atlas-windows-x64.zip) | 完整解压后双击「启动太阳系.exe」，保留旁边的 HTML 和「组件」文件夹 |
| 断网使用 | [独立 HTML](https://github.com/song884444/solar-atlas/releases/latest/download/solar-atlas.html) | 下载后在 Edge 或 Chrome 打开，所有纹理和程序都在一个文件里 |
| 快速看效果 | [60 秒操作演示 · 1080p](https://github.com/song884444/solar-atlas/releases/latest/download/solar-atlas-demo-1080p.mp4) | 涵盖近景、剖面、大小对比、月相和日全食 |
| 导入支持视频的壁纸软件 | [两分钟纯净循环 · 1440p](https://github.com/song884444/solar-atlas/releases/latest/download/solar-atlas-loop-1440p.mp4) | 2560 × 1440，30 帧每秒，无声、无按钮 |
| 选一张静态壁纸 | [4K 画集](https://github.com/song884444/solar-atlas/releases/latest/download/solar-atlas-gallery-4k.zip) | 包含 8 张 3840 × 2160 原图和本地浏览页 |

校验文件可取自 [SHA256SUMS.txt](https://github.com/song884444/solar-atlas/releases/latest/download/SHA256SUMS.txt)。GitHub 的 **Code → Download ZIP** 提供源码，桌面成品请从上表或 [Releases](https://github.com/song884444/solar-atlas/releases) 下载。

## 试一试

- **探索天体**　点击太阳、八大行星或月球，查看中文简介、天文数据、专属动画与内部构造。自动巡游会轮流带你到这 10 个目的地。
- **比较直径**　在「大小对比」里切换对照天体。两个球体用相同的比例绘制，虚线小圈帮助定位很小的天体。
- **观察月相**　进入「月球 → 月相变化」，点选八种月相，或播放一个完整的朔望月。
- **看一次日全食**　在上方选择「日全食」，点击初亏、食既、食甚、生光或复圆，可以停在对应时刻。

| 地球 · 城市之夜 | 土星 · 侧看光环 |
| --- | --- |
| ![城市灯光与云层](docs/screenshots/night.jpg) | ![土星光环与阴影](docs/screenshots/saturn.jpg) |
| **木星 · 地球大小对比** | **日全食 · 生光** |
| ![木星与地球的平均直径对比](docs/screenshots/size-comparison.jpg) | ![日冕与钻石环](docs/screenshots/eclipse.jpg) |

## 桌面版与浏览器操作

桌面版已在 Windows 11 x64 主屏验证。运行需要 .NET Framework 4.x、[Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) 和支持 WebGL 2 的显卡。缺少运行时时，可使用[微软官方在线安装程序](https://go.microsoft.com/fwlink/p/?LinkId=2124703)。浏览器版可直接打开。

桌面空闲几秒后会收起操作栏。将鼠标移到屏幕上沿或任务栏上方即可调出。桌面图标仍可正常操作，挡住目标时可用底部导航或右键任务栏里的土星图标。程序不更改 Windows 原壁纸，也不设置开机启动。右键托盘图标选「退出太阳系」即可退出。

浏览器中可以拖动视角、滚轮缩放或拖动近景球体。单击空白处返回全景。

| 按键 | 操作 | 按键 | 操作 |
| --- | --- | --- | --- |
| 空格 | 暂停或继续 | 左右方向键 | 上一个或下一个天体 |
| T | 自动巡游 | E | 日全食 |
| H | 纯净画面 | F | 全屏 |
| L | 显示名称 | O | 显示轨道 |
| Home | 回到全景 | Esc | 关闭面板或返回 |

完整操作与显示设置见[使用说明](docs/usage.zh-CN.txt)。

## 从源码构建

安装 Node.js 20 或更高版本。生成网页只需 Node.js 标准库。

```sh
node scripts/build.cjs
node scripts/build.cjs --site
```

第一条命令输出单文件 `dist/solar-atlas.html`。第二条命令同时生成静态网站 `dist/site/`，可以部署在子目录。本站将该目录的内容发布到 `gh-pages` 分支。网站的纹理、图标和脚本都来自同一站点。

在 Windows x64 上，还可使用 .NET Framework 自带的 C# 编译器生成桌面版。先从 NuGet 下载 [Microsoft.Web.WebView2 1.0.3537.50](https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg)，把原始 `.nupkg` 放到仓库根目录。脚本会校验 SHA-256，提取必需的库和授权文件，再编译到 `dist/太阳系漫游/`。

```powershell
.\scripts\build-windows.ps1
```

运行交互测试需要本地安装的 Edge（Windows）或 Chrome（其他平台）。也可将环境变量 `CHROME_PATH` 设为 Chromium 兼容浏览器的可执行文件路径。

```sh
npm ci
npm test
```

测试覆盖天体点选、90 组有序直径对比、月相、日食、自动巡游、暂停和设置保存。网页渲染与交互位于 `src/`，Windows 桌面宿主位于 `src/Shell.cs`，处理过的纹理和图标位于 `assets/`。

## 数据与素材

全景为了便于观察，压缩了轨道间距并调整了视觉尺寸和运动速度。设置中可按实际公转周期比运行。画面初始位置由构图决定，不能用作实时星历。剖面层厚、天气和日食过程均为示意。

天文资料参考 [NASA Science](https://science.nasa.gov/solar-system/) 和 [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)。天体、光环和银河贴图改编自 [Solar System Scope](https://www.solarsystemscope.com/textures/)，遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，经过缩放、调色、重投影和动态光照处理。图标、预览及视频也使用了这些贴图。完整来源见[资料与授权](docs/credits.zh-CN.txt)。
