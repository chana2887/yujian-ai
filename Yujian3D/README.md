# 羽见 AI · 正手高远球三维复盘

## 快速使用

下载配套的 Yujian-3D.html，使用桌面版 Edge 或 Chrome 打开。演示无需联网或安装 Blender。网页内可拖动旋转、滚轮缩放，空格播放，方向键逐帧，点击时间条下的文字可以跳到相应阶段。三维渲染需要 WebGL。若浏览器禁用硬件加速，可改放 Yujian-Replay.mp4。

从“持拍侧”开始，点“看伸肘”再点“关节”。切到“背后”，打开“叠影”，拖动透明度。切换“全场”即可看到后场示意球路。右侧原片可放大，关闭时返回所选时间。点击“双拍分析”可以导入其他视频、手动校正关节、标注落区、保存训练组和导出报告。档案存在浏览器本地。

## 答辩时可以这样介绍

拿手机拍一段高远球，最容易看清的是抬手的时机，最难从单机位判断的是球拍与身体的前后关系。我们先用 MediaPipe 找到人体关键点，再用两段公开录像制作一个可以转动视角的教学示例。遇到手臂互相遮挡时，算法可能把另一只手当成持拍手。我们保留原片和逐帧校正功能，让使用者能检查依据。

二维页按持拍腕相对肩的高度寻找候选帧。三维页人工选择了更接近挥拍的两帧，A 为 1.40 秒，B 为 1.48 秒。两种选择可能不同。三维动画以人工关键姿势为主，使用肩部估计、髋部位置做小幅修正，共用动作模板，针对 B 拍调整时序和部分关节。腿部采用逆向运动学，拍柄跟随手掌。关节角是模型几何量，球拍、球路和绝对站位用来解释动作，无法据此计算真实速度或评价技术高低。建议文字为分阶段规则提示。

## 工程与复现

* Yujian-Court.blend 是 A 拍的独立动画，25 帧每秒、共 60 帧。打开定位到第 36 帧，回到第 1 帧再播放。可在场景属性切换 Replay 与 Court overview 相机。Teaching path 默认隐藏，需要时在大纲视图中显示。工程使用分段网格的关键帧动画，未绑定通用蒙皮骨架。
* athlete.glb 提供模型，tracks.json 提供两段动画。两者由 athlete.py 生成。网页对 Blender 的坐标及旋转做轴向转换，再按采样帧回放。单独打开 GLB 只看到静态姿势。
* 执行 python build.py 即可在工程目录的上一级生成单文件网页。需要 Python 3.9 或更新版本。index.html 是打包模板。运行网页无需 Python。
* 仅当需要重建三维资产时，在工程副本中用带 bpy 4.5.4 的独立 Python 3.11 环境运行 python athlete.py，然后运行 python build.py。生成脚本会重置当前 Blender 会话并写出同名文件，请勿在有未保存内容的交互窗口内运行。
* engine.js 负责真实视频推理。tracking 保存逐帧图像点及 world 坐标。未检出时为空数组。main.js 包含双拍分析、人工校正与训练档案。lab.html、lab.css、replay.js 是三维页。samples.js 含原片信息与公开数据统计。打包时用 tracking 文件替换旧的检测结果。
* 验证记录：独立打开 blend，比对 60 帧 × 16 个动画对象的位置和四元数，检查第 36 帧球心与模型拍面中心重合。在浏览器对两拍分别抽查 0、1.00、1.40、1.72、2.36 秒的时间轴与视频播放位置。已试用重新导入、推理、标注、归档、读取和导出。这些测试验证程序和时间同步，未验证人体运动学精度。

## 素材与开源许可

MultiSenseBadminton，Seong 等，CC0。正手高远球实拍片段经过截取、裁切及转码。https://doi.org/10.6084/m9.figshare.c.6725706.v1

比赛示例由 Badminton klub Ljubljana 提供，CC BY 3.0，经过剪辑、裁切、静音和姿态叠加。https://commons.wikimedia.org/wiki/File:Zmagovalna_to%C4%8Dka_Kaje_Stankovi%C4%87_za_tretji_naslov_slovenske_prvakinje.webm
https://creativecommons.org/licenses/by/3.0/

MediaPipe Tasks Vision，Google，Apache 2.0，见 vendor/LICENSE.txt。https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker

Three.js r160 及附属模块，MIT，见 vendor/LICENSE。https://threejs.org/

