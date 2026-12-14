# 水果忍者 · Joy-Con Arcade

一款可部署到 GitHub Pages 的繁體中文網頁水果切切樂。使用原生 Canvas 與 TypeScript 製作，無遊戲素材依賴。

## 功能

- Joy-Con 透過 WebHID 讀取陀螺儀與按鈕：傾斜控制刀刃位置，按住手把按鈕揮動時才會切水果。
- 滑鼠、觸控與鍵盤備援操作；方向鍵或 WASD 移動，空白鍵切水果。
- 炸彈、漏接扣命、連擊加分、最高分儲存、音效與響應式版面。
- GitHub Actions 自動建置並部署 GitHub Pages。

## 本機執行

需要 Node.js 20 或更新版本。

```bash
npm install
npm run dev
```

## Joy-Con 設定

先在電腦的藍牙設定將 Joy-Con 配對，再用 Chrome 或 Edge 開啟 HTTPS 網頁。按「連接 Joy-Con 陀螺儀」，在瀏覽器裝置視窗選取 Joy-Con，並保持手把不動約半秒完成校準。按下 Joy-Con 前端 L 鍵，將目前指向定位為前方和畫面中心；之後左右傾斜控制準心水平移動，前後傾斜控制垂直移動。重新握好手把後，再按 L 可重新定位。按住 A、B、ZR、R 或 SL/SR，再揮動手把即可切水果。不同 Joy-Con 的按鈕配置不同；滑鼠、觸控和鍵盤仍可作為備援。陀螺儀存取使用 WebHID，瀏覽器會在連線時要求明確選取裝置。

## 發佈到 GitHub

1. 建立 GitHub repository，將本專案推送到 `main` 分支。
2. 到 repository 的 **Settings → Pages**，將 **Build and deployment** 的來源設為 **GitHub Actions**。
3. 每次推送到 `main` 後，Actions 會自動建置並發佈網站。

## 專案結構

```text
src/
  game.ts       遊戲狀態、Canvas、碰撞、鍵盤與手把輸入
  main.ts       頁面結構與遊戲初始化
  style.css     版面、視覺樣式與行動版調整
index.html      網頁入口
vite.config.ts  Vite 設定（相對路徑，適用 Pages 子路徑）
.github/workflows/deploy.yml  GitHub Pages 自動部署
```
