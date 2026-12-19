# 水果忍者 · Camera Arcade

一款可部署到 GitHub Pages 的繁體中文網頁水果切切樂。使用全螢幕鏡頭背景，讓食指準心、遊戲水果與資訊直接疊在視訊畫面上。

## 功能

- MediaPipe 在瀏覽器本機辨識手部：食指尖控制刀刃，快速揮動手指形成刀痕並切水果。
- 開始遊戲前必須啟用鏡頭；水果與炸彈放大，水果拋擲高度提高，玩家有 7 顆心。
- 滑鼠、觸控與鍵盤備援操作；方向鍵或 WASD 移動，空白鍵切水果。
- 炸彈、漏接扣命、連擊加分、最高分儲存、音效與響應式版面。
- GitHub Actions 自動建置並部署 GitHub Pages。

## 本機執行

需要 Node.js 20 或更新版本。

```bash
npm install
npm run dev
```

## 鏡頭手指操作

用 Chrome 或 Edge 開啟 HTTPS 網頁，按「啟用鏡頭手指追蹤」並允許鏡頭權限。視訊會鋪滿整個遊戲畫面，食指準心、遊戲物件與分數等資訊疊在視訊上；伸出食指移動準心，再快速揮動手指切水果。MediaPipe 在瀏覽器本機處理影像，不會上傳；首次使用需下載手部辨識模型。滑鼠、觸控、方向鍵或 WASD 也可操作。

## 發佈到 GitHub

1. 建立 GitHub repository，將本專案推送到 `main` 分支。
2. 到 repository 的 **Settings → Pages**，將 **Build and deployment** 的來源設為 **GitHub Actions**。
3. 每次推送到 `main` 後，Actions 會自動建置並發佈網站。

## 專案結構

```text
src/
  game.ts       遊戲狀態、Canvas、碰撞與輸入
  hand-tracker.ts  鏡頭串流與食指追蹤
  main.ts       頁面結構與遊戲初始化
  style.css     版面、視覺樣式與行動版調整
index.html      網頁入口
vite.config.ts  Vite 設定（相對路徑，適用 Pages 子路徑）
.github/workflows/deploy.yml  GitHub Pages 自動部署
```
