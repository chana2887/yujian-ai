# 羽见 AI 5.0 · 挥拍复盘

用桌面 Chrome 或 Edge 打开单文件 Yujian-5.0.html。原片、人物、运动数据和本地推理模型都已打包。需要开启 WebGL。打开后点「起始」再按播放，可从准备看完整段。点「同向」核对实拍，点「斜侧」观察持拍手与身体间的距离。可拖动旋转、滚轮缩放，左右键逐帧、空格播放。开启残影可以选择整个人物或只看持拍臂。轨迹随球拍开关切换拍头中心和手腕。

## 实拍来源和适用范围

- 01 至 04 为四段完整挥拍。05 只到引拍，06 和 07 是准备动作。示例来自同一机位的匿名训练片段。最后一项是远景丢点测试，证据不足会暂停三维显示。
- 7 段近景样例通过原片的遮挡框和深色短裤近似定位头部与骨盆的横向移动。双腕、步法与动作时刻经人工核对。遮挡期间部分手部位置为估计，未标记真实触球时刻。V2 动作轨迹提供身体转动、骨段深度和拍面方向的先验。肘角由拟合骨架计算，不适合独立评定技术水平。
- 新录像默认使用 MediaPipe 单目推理。仅当文件字节与内置样例完全相同，且未裁剪或分段，才允许复用已核对标注，导入时可取消勾选。标定四角用于估计地面位置，空中位置不能按同一投影计算。多人、切镜、出画、模糊及远景容易丢失关节。
- 单人全身侧拍的单次高远球可以做三帧校准。先选持拍手与朝向，再在引拍、手腕过顶、随挥时分别暂停，点时间轴上方对应按钮，最后点「按三帧拟合」。首尾各保留一帧，每两处标记至少间隔两帧。此方式以实拍躯干、双脚和与动作方向一致的手腕观测调整 V2 动作。不要用于连续多拍或其他技术。
- 对于约束拟合，点击「校正手腕」，在右侧原片点持拍腕。黄绿色圆圈显示当前目标。修正向相邻帧逐渐衰减，可连续撤销。切换片段前先导出，JSON 包含当前姿态与目标。不支持网页重新导入 JSON。
- 高度、转体、肘腕深度和拍面仍含推断。没有跟踪真实羽毛球，没有恢复整场比赛。顶部「动作分析与档案」是原有独立的 3.0 训练页面，保留其示范动画、示意球路与署名。

## 实现

1. observe.py 从匿名侧拍画面提取头部遮挡区域与短裤中心，写出 observations.json。重跑需 Python、NumPy 和 FFmpeg，可传入 FFmpeg 可执行文件路径。阈值只用于随附的固定机位片段。
2. anchors.js 记录零起始帧、双腕近似像素、脚踝位置和阶段对应表。采用分段单调三次插值，各段独立定时。不完整片段 只映射实际出现的阶段。
3. retarget.js 将双腕图像误差反馈到上臂与前臂方向，并对髋、膝、踝求逆运动学。使用固定骨长、连续骨段旋转和帧间四元数插值。球拍原点距持拍腕 5.8 厘米。稳定朝向来自整段运动，遮挡区域无法推断精确视线。
4. reconstruct.js 处理通用估计，统一相机和 Three.js 的纵轴与深度轴，做关节限幅、可见性加权滤波和短缺口插值，避免单帧左右互换。少于十帧的孤立段不显示。
5. court.js 在三维空间绘制，main.js 以视频时钟同步画面。轨迹可视化是球拍或手腕的位置历史，与球路无关。

## 构建与验证

在解压后包含 YujianV5 目录的父目录运行下列命令。单独构建网页只需 Python 3.9 或更高版本，已包含预处理结果。

```
python YujianV5/build.py
node YujianV5/verify.cjs
blender -b -P YujianV5/blender_import.py -- YujianV5/Yujian-motion-A.json replay.blend
```

浏览器测试需 Node、Playwright 与 Chromium。可用环境变量 CHROMIUM 指定可执行文件。Blender 导入脚本按 4.5 环境测试，目标文件需使用未占用的新名称。随包 JSON 对应示例 01 的 60 帧，选手 A。导入脚本检查八根肢体骨骼的起点与网页导出坐标。生成对照视频可运行 node YujianV5/movie.cjs，然后用 FFmpeg 将 frames5 中的连续 JPG 按每秒 25 帧编码。

```
ffmpeg -framerate 25 -i frames5/%04d.jpg -c:v libx264 -crf 15 -pix_fmt yuv420p replay.mp4
```

## 本轮核对

| 片段 | 手动过顶参考帧 | 模型持拍腕最高帧 |
| --- | --- | --- |
| 01 | 42 | 42 |
| 02 | 32 | 33 |
| 03 | 39 | 39 |
| 04 | 34 | 35 |

表中帧号从 1 开始，与网页一致。四段均为参与拟合的样例。这个检查反映事件定时与拟合结果是否一致，不能据此得到未知视频误差或真实触球精度。通用模式另行关闭标注复用，测试原片重新导入、方向、三帧拟合、标腕与撤销。示例 01 整段共 60 帧，Blender 与网页骨骼起点坐标最大差约 0.00000049 米，仅反映数据传输的一致性。

## 资源与许可



- 实际使用 Google MediaPipe Tasks Vision 和 Pose Landmarker Full 模型，随附 classic/vendor/LICENSE.txt。代码仓库 https://github.com/google-ai-edge/mediapipe ，说明 https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker 。模型文件 SHA-256 为 5134A3AAD27A58B93DA0088D431F366DA362B44E3CCFBE3462B3827A839011B1。
- 实际使用 Three.js r160、GLTFLoader、OrbitControls、BufferGeometryUtils。MIT 许可见 classic/vendor/LICENSE。https://github.com/mrdoob/three.js
- MultiSenseBadminton，S. Kim 与 M. Seong，CC0，https://doi.org/10.6084/m9.figshare.c.6725706.v1 。片段截取、转码、姿态提取与三维可视化。旧版媒体作者和许可详见 classic/credits.csv。保留原有署名及相应许可。
- 平滑思路参考 Casiez、Roussel、Vogel 的 1€ Filter（https://gery.casiez.net/1euro/）与 MediaPipe 的 landmarks_smoothing_calculator_utils.cc。这里采用速度自适应滤波并加入可见性权重及短缺口处理，非原项目标准实现。
- 球场和姿态分开处理的思路参考 https://github.com/jhwang7628/monotrack 。本项目未导入 MonoTrack 代码、模型、自动球场检测和羽毛球轨迹估计。
- 动作映射参考 Three.js 的 SkeletonUtils 思路，实际根据自有 Blender 人物的分件、局部轴、骨长和关键点自编。模板建模代码为 classic/athlete.py，勿与 4.0 导入脚本混用。

