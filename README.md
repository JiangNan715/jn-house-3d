# JN · 三层欧式自建房 3D 漫游

基于 Three.js 的网页版住宅漫游，按约 140㎡ 地基（13.0 × 10.8 m）设计的三层欧式自建房。

**在线查看：<https://jiangnan715.github.io/jn-house-3d/>**

## 功能

- 总览 / 单层剖切：1F、2F、3F、总览自由切换
- 第一人称漫游：WASD 移动、鼠标拖拽环视、楼梯上下楼
- 屋顶、家具、房间标签独立开关
- 白天 / 黄昏两套光照
- 三层退台大露台：黑色钢构玻璃廊架、白色宝瓶栏杆、东侧塔楼蓝色四坡顶

## 本地运行

```bash
cd house_3d_tour
python -m http.server 8123 --bind 127.0.0.1
```

浏览器打开 <http://127.0.0.1:8123/index.html>。

> 请通过本地 HTTP 服务打开，不要直接双击 `index.html`，否则 ES Module 会被浏览器拦截。

## 结构

```
index.html          页面与 UI
styles.css          界面样式
src/data.js         尺寸、墙体、门窗、房间与家具数据
src/materials.js    材质与贴图
src/builder.js      建筑、屋顶、露台、门窗与栏杆
src/furniture.js    家具模型
src/main.js         场景、相机、漫游与交互
vendor/             本地化的 Three.js 与扩展，无运行时 CDN 依赖
```

## 说明

- 地基面积约 140.4㎡；三层退台后，西/中段为平屋面，东侧塔楼为蓝色四坡顶。
- 所有依赖均已本地化，断网也能运行。
