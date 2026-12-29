import { Game } from './game'
import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <main class="fullscreen-game" id="arena" aria-label="水果忍者全螢幕遊戲區">
    <video class="camera-background" id="camera" autoplay playsinline muted aria-label="鏡頭背景與手部追蹤畫面"></video>
    <div class="camera-shade"></div>
    <canvas id="game" aria-label="水果忍者遊戲畫面"></canvas>
    <div class="crosshair" id="crosshair"><span></span></div>

    <header class="hud-top">
      <a class="hud-brand" href="#" aria-label="防災忍者首頁"><span>✦</span> SAFE NINJA</a>
      <div class="hud-stats">
        <div><small>分數</small><strong id="score">000</strong></div>
        <div><small>最高</small><strong id="best">000</strong></div>
        <div class="lives" id="lives" aria-label="剩餘生命">${Array.from({ length: 7 }, () => '<span>♥</span>').join('')}</div>
      </div>
      <div class="hud-mode" id="modeBadge">關卡模式</div>
      <div class="hud-actions">
        <button class="hud-button" id="sound" aria-label="切換音效">♫</button>
        <button class="hud-button" id="fullscreen" aria-label="切換全螢幕">⛶</button>
      </div>
    </header>

    <section class="question-panel" aria-live="polite">
      <div class="question-scene" id="sceneLabel">防災數學任務</div>
      <p id="questionText">啟用鏡頭並開始遊戲後，題目會出現在這裡。</p>
    </section>

    <div class="hud-status"><i class="status-dot" id="statusDot"></i><span id="controllerStatus">鏡頭尚未啟用</span></div>
    <button class="connect-button hud-camera-button" id="connect">啟用鏡頭手指追蹤 <span>＋</span></button>
    <div class="hud-help" id="hudHelp">食指移動準心・快速揮動砍答案</div>
    <div class="hud-streak">BEST STREAK <b id="streak">0</b></div>

    <div class="overlay" id="overlay">
      <div class="overlay-card">
        <div class="overlay-icon" id="overlayIcon">🍉</div>
        <div class="overlay-kicker" id="overlayKicker">DISASTER PREP · MATH</div>
        <h1 id="overlayTitle">防災忍者出任務！</h1>
        <p id="overlayText">選擇遊戲模式，再啟用鏡頭。伸出食指移動準心，用揮動手指進行挑戰。</p>
        <div class="mode-picker" role="group" aria-label="選擇遊戲模式">
          <button class="mode-choice selected" id="modeLevels" aria-pressed="true"><strong>關卡模式</strong><span>10 關情境數學，逐關提升速度</span></button>
          <button class="mode-choice" id="modeEndless" aria-pressed="false"><strong>無盡模式</strong><span>切防災物品加分，避開一般物品</span></button>
        </div>
        <button class="connect-button overlay-camera-button" id="overlayCamera">啟用鏡頭</button>
        <button class="start-button" id="start" disabled><span>開始遊戲</span><b>→</b></button>
        <div class="overlay-foot">影像在本機辨識 · 也可使用滑鼠或觸控</div>
      </div>
    </div>
    <div class="combo" id="combo"></div>
  </main>
`

new Game({
  canvas: document.querySelector<HTMLCanvasElement>('#game')!,
  arena: document.querySelector<HTMLElement>('#arena')!,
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
  statusDot: document.querySelector<HTMLElement>('#statusDot')!,
  connectButton: document.querySelector<HTMLButtonElement>('#connect')!,
  overlayCameraButton: document.querySelector<HTMLButtonElement>('#overlayCamera')!,
  camera: document.querySelector<HTMLVideoElement>('#camera')!,
  sceneLabel: document.querySelector<HTMLDivElement>('#sceneLabel')!,
  questionText: document.querySelector<HTMLParagraphElement>('#questionText')!,
  questionPanel: document.querySelector<HTMLElement>('.question-panel')!,
  modeBadge: document.querySelector<HTMLDivElement>('#modeBadge')!,
  hudHelp: document.querySelector<HTMLDivElement>('#hudHelp')!,
  levelModeButton: document.querySelector<HTMLButtonElement>('#modeLevels')!,
  endlessModeButton: document.querySelector<HTMLButtonElement>('#modeEndless')!,
})

document.querySelector<HTMLButtonElement>('#fullscreen')?.addEventListener('click', () => {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.()
})
