# 水果忍者 · Camera Arcade

一款可部署到 GitHub Pages 的繁體中文網頁水果切切樂。使用全螢幕鏡頭背景，讓食指準心、遊戲水果與資訊直接疊在視訊畫面上。

## 功能

- MediaPipe 在瀏覽器本機辨識手部：食指尖控制刀刃，快速揮動手指切中正確答案。
- 關卡模式以情境式防災數學題涵蓋加減乘除；每題將三個數字選項作為防災物資拋出，逐關加快拋落速度。
- 無盡模式混合防災物品與一般物品：切中防災物品得分，切中一般物品失去生命，歸零後顯示分數統計。
- 開始遊戲前必須啟用鏡頭；玩家有 7 顆心。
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

開啟首頁時不會啟動鏡頭。選擇模式並按開始後，瀏覽器才會要求鏡頭權限，允許後直接進入遊戲。關卡模式每題會拋出三個帶數字的防災物資選項，題型包括加法、減法、乘法與除法；答對累積通關進度並逐關加速。無盡模式混合防災物品與一般物品，切中防災物品得分、漏掉防災物品或切中一般物品都扣心；生命歸零後顯示統計。無盡模式也會隨波次增加速度。兩種模式都用食指移動準心、快速揮動切物件。MediaPipe 在瀏覽器本機處理影像，不會上傳；首次使用需下載手部辨識模型。滑鼠、觸控、方向鍵或 WASD 也可操作。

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
