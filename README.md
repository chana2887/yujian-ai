# 羽见 AI · 羽毛球动作复盘

用一段侧拍录像观察引拍、过顶和随挥。原片与三维人物共用时间轴。暂停后可以转动视角、添加残影，或回到原片校正手腕。

**[播放或下载 50 秒宣传片（720p）](https://raw.githubusercontent.com/chana2887/yujian-ai/main/Yujian-Promo-720p.mp4)**　·　[中文字幕](Yujian-Promo.zh-CN.srt)　·　[下载整个仓库](https://github.com/chana2887/yujian-ai/archive/refs/heads/main.zip)

## 如何查看

宣传片已内嵌简体中文字幕，另附 SRT 字幕。1080p 母版按上传大小限制分为两段。在解压的仓库根目录使用 Python 3.9 或更新版本执行 `python join_video.py`，脚本会合并、校验 SHA-256 并生成 Yujian-Promo.mp4。直接看宣传片可下载上方 720p 版本。

### 生成可直接打开的合集

下载并解压整个仓库，进入包含本页 README 的目录。在 Windows 上可用 `py -3 package.py`，macOS 或 Linux 可用 `python3 package.py`。只依赖 Python 3.9 以上版本的标准库，无需联网安装依赖。

- `dist/Yujian-Collection.zip` 包含版本入口、宣传片、字幕、署名与 Blender 工程。
- `dist/Yujian-Archive.html` 可直接切换五个版本和两个实验页，也可以导出独立网页。
- 只需构建网页时，运行 `python build_all.py`。建议从 `dist/Yujian-5.0.html` 开始。
- 仅看历史视频可浏览 [demos](demos)，实验项目位于 [labs](labs)。五个版本共用的一些资源由 Git 自动去重。

公开包未包含早期比赛移动素材 rally2.mp4。构建脚本会改用第一和第三段进行对照，原始索引和署名保留。此差异只涉及旧版比赛移动对照，不影响四段高远球演示。构建时使用临时副本，原始工程保持不变。

## 五个版本

| 版本 | 工程目录 | 展示内容 |
| --- | --- | --- |
| V1 | [Yujian](Yujian) | 二维姿态和动作分析 |
| V2 | [Yujian3D](Yujian3D) | 三维球场、人物与教学示范 |
| V3 | [YujianV3](YujianV3) | 训练档案、连续肢体和多球类示例 |
| V4 | [YujianV4](YujianV4) | 单目三维映射和场地标定实验 |
| V5 | [YujianV5](YujianV5) | 实拍同步、主动校准、拍头轨迹和 Blender 导出 |

## 怎样复盘一拍

用桌面版 Chrome 或 Edge 打开构建出的 Yujian-5.0.html，开启 WebGL。在第一个示例里点击起始，再点播放。跳到第 42 帧观察手腕过顶，切换同向和斜侧视角，开启残影比较手臂位置。

处理新录像时，用固定机位拍到全身，尽量保留准备和收拍。单次侧拍高远球可以依次标出引拍、过顶和随挥三帧再拟合。比赛远景、双人重叠和转播切镜可能导致识别失败。

## 方法与限制

四段完整挥拍样例经人工核帧，结合录像位置和 V2 动作先验进行约束拟合。实拍中未直接观测到的关节深度、拍面朝向和遮挡段均包含估计。过顶帧不等于真实触球帧。教学页的羽毛球轨迹仅供演示。V4 保留了早期映射的局限，演示建议使用 V5。

## 素材与署名

宣传片使用 MultiSenseBadminton 的匿名训练片段，S. Kim 与 M. Seong，[CC0 数据集](https://doi.org/10.6084/m9.figshare.c.6725706.v1)。片段经过裁切、变速、并排对照和字幕叠加。配乐与音效由程序合成。

其他示例的作者、原始链接、裁切时段及许可证见 [credits.csv](YujianV3/credits.csv)。CC BY-SA 的改编素材沿用其对应协议。MediaPipe、Three.js 等第三方组件保留原有许可，见各版本 vendor 目录。模型构建源码和演示局限见 [V5 说明](YujianV5/README.md)。
