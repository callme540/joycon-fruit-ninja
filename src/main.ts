import { Game } from './game'
import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="#" aria-label="水果忍者首頁"><span class="brand-mark">✦</span><span>FRUIT<span class="brand-light">NINJA</span></span></a>
      <div class="top-note"><span class="live-dot"></span> ARCADE MODE</div>
      <button class="sound-button" id="sound" aria-label="切換音效">♫ <span>音效開啟</span></button>
    </header>

    <section class="intro">
      <div class="eyebrow"><span>01</span> CAMERA HAND TRACKING</div>
      <h1>刀起，<span>果落。</span></h1>
      <p>伸出食指追蹤準心，快速揮動手指切開水果。</p>
    </section>

    <section class="game-layout" aria-label="遊戲區">
      <aside class="side-panel left-panel">
        <div class="score-label">本局分數</div><div class="score-value" id="score">000</div>
        <div class="divider"></div>
        <div class="score-label">最高紀錄</div><div class="best-value" id="best">000</div>
        <div class="lives" id="lives" aria-label="剩餘生命"><span>♥</span><span>♥</span><span>♥</span></div>
        <div class="side-hint">漏掉水果<br />或切到炸彈會失去生命</div>
      </aside>

      <div class="arena-wrap">
        <div class="arena" id="arena">
          <div class="arena-grid"></div>
          <div class="arena-topline"><span class="round-label">CLASSIC · ROUND 01</span><span class="timer"><i></i> 無盡模式</span></div>
          <canvas id="game" aria-label="水果忍者遊戲畫面"></canvas>
          <video class="camera-preview" id="camera" autoplay playsinline muted aria-label="鏡頭手部追蹤畫面"></video>
          <div class="crosshair" id="crosshair"><span></span></div>
          <div class="overlay" id="overlay">
            <div class="overlay-card">
              <div class="overlay-icon" id="overlayIcon">🍉</div>
              <div class="overlay-kicker" id="overlayKicker">READY, NINJA?</div>
              <h2 id="overlayTitle">水果時間！</h2>
              <p id="overlayText">開啟鏡頭後伸出食指移動準心，快速揮動手指切水果；也可用滑鼠或觸控。</p>
              <button class="start-button" id="start"><span>開始遊戲</span><b>→</b></button>
              <div class="overlay-foot">切水果得分 <span>✦</span> 閃避炸彈</div>
            </div>
          </div>
          <div class="combo" id="combo"></div>
        </div>
        <div class="arena-caption"><span><i class="caption-dot"></i> 刀刃已就緒</span><span>BEST STREAK <b id="streak">0</b></span></div>
      </div>

      <aside class="side-panel right-panel">
        <div class="controller-title"><span class="controller-icon">◉</span> 控制方式</div>
        <div class="control-row"><span class="keycap">食指</span><span>移動準心</span></div>
        <div class="control-row"><span class="keycap">快揮</span><span>手指揮刀</span></div>
        <div class="control-row"><span class="keycap">← →</span><span>鍵盤移動</span></div>
        <div class="control-row"><span class="keycap">空白</span><span>切水果</span></div>
        <div class="divider"></div>
        <div class="device-status"><span class="status-dot" id="statusDot"></span><span id="controllerStatus">鏡頭尚未啟用</span></div>
        <button class="connect-button" id="connect">啟用鏡頭手指追蹤 <span>＋</span></button>
        <div class="controller-note">需允許鏡頭。影像只在此裝置即時辨識，不會上傳。</div>
      </aside>
    </section>

    <footer class="footer"><span>© 2026 FRUIT NINJA ARCADE</span><span>練習你的忍者之道 <b>✦</b></span><span>DESIGNED FOR JOY</span></footer>
  </main>
`

new Game({
  canvas: document.querySelector<HTMLCanvasElement>('#game')!,
  arena: document.querySelector<HTMLDivElement>('#arena')!,
  startButton: document.querySelector<HTMLButtonElement>('#start')!,
  overlay: document.querySelector<HTMLDivElement>('#overlay')!,
  overlayTitle: document.querySelector<HTMLHeadingElement>('#overlayTitle')!,
  overlayText: document.querySelector<HTMLParagraphElement>('#overlayText')!,
  overlayIcon: document.querySelector<HTMLDivElement>('#overlayIcon')!,
  overlayKicker: document.querySelector<HTMLDivElement>('#overlayKicker')!,
  score: document.querySelector<HTMLDivElement>('#score')!,
  best: document.querySelector<HTMLDivElement>('#best')!,
  lives: document.querySelector<HTMLDivElement>('#lives')!,
  combo: document.querySelector<HTMLDivElement>('#combo')!,
  streak: document.querySelector<HTMLElement>('#streak')!,
  crosshair: document.querySelector<HTMLDivElement>('#crosshair')!,
  status: document.querySelector<HTMLSpanElement>('#controllerStatus')!,
  statusDot: document.querySelector<HTMLSpanElement>('#statusDot')!,
  connectButton: document.querySelector<HTMLButtonElement>('#connect')!,
  camera: document.querySelector<HTMLVideoElement>('#camera')!,
})
