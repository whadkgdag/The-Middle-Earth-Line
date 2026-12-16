# 中土战线 · The Middle Earth Line

魔戒世界观 3D 自走棋原型 —— 项目五「使用智能体做 3D 建模」作业。

技术栈：GLB 模型 + Three.js + 基础贴图 + 简单关键帧动画

## 四个棋子

| 棋子 | 素材 | 特点 |
| --- | --- | --- |
| 游侠 Ranger | assets/ranger.glb | 高速近战 |
| 弓手 Archer | assets/archer.glb | 远程输出 |
| 守备 Guard | assets/guard.glb | 高血量前排 |
| 兽人 Orc | assets/orc.glb | 敌方单位 |

## 怎么跑

1. 双击 `启动.bat`（或在本目录执行 `python -m http.server 8000`）
2. 浏览器打开 http://localhost:8000 看主界面，http://localhost:8000/preview.html 看棋子模型一览

> 必须用本地服务打开，直接双击 index.html 会因为浏览器的安全策略读不到 GLB。

## 目录

- `index.html` / `js/main.js` 棋盘主界面与战斗逻辑
- `preview.html` / `js/preview.js` 棋子模型预览台
- `assets/*.glb` 模型，`assets/textures/*.png` 贴图
- `生成模型.py` 模型与贴图生成脚本
- `截图/` 运行效果图