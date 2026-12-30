import { Game } from './game'
import { renderGameTitle } from './game-title'
import { setupDisasterEducation } from './disaster-education'
import './style.css'
import './game-display.css'

const app = document.querySelector<HTMLDivElement>('#app')!
const baseUrl = import.meta.env.BASE_URL

app.innerHTML = `
  <main class="fullscreen-game home-screen" id="arena" aria-label="防災小英雄遊戲區">
    <video class="camera-background" id="camera" autoplay playsinline muted aria-label="鏡頭背景與手部追蹤畫面"></video>
    <div class="camera-shade"></div>
    <canvas id="game" aria-label="水果忍者遊戲畫面"></canvas>
    <div class="crosshair" id="crosshair"><span></span></div>

    <header class="hud-top">
      <a class="hud-brand" href="#" aria-label="防災小英雄首頁"><span>✦</span> 防災小英雄</a>
      <div class="hud-stats">
        <div><small>分數</small><strong id="score">000</strong></div>
        <div><small>最高</small><strong id="best">000</strong></div>
        <div class="lives" id="lives" aria-label="剩餘生命">${Array.from({ length: 7 }, () => '<span>♥</span>').join('')}</div>
        <div id="campaignClock" class="campaign-clock" hidden><small>用時</small><strong id="elapsedTime">00:00.00</strong></div>
      </div>
      <div class="hud-mode" id="modeBadge">關卡模式</div>
      <div class="hud-actions">
        <button class="hud-button" id="sound" aria-label="切換音效">♫</button>
        <button class="hud-button" id="fullscreen" aria-label="切換全螢幕">⛶</button>
      </div>
    </header>

    <section class="question-panel" aria-live="polite">
      <div class="question-portrait"><img id="questionPortrait" alt="" /><strong id="questionSpeaker">果果</strong></div>
      <div class="question-copy">
      <div class="question-scene" id="sceneLabel">防災數學任務</div>
      <p id="questionText">啟用鏡頭並開始遊戲後，題目會出現在這裡。</p>
      </div>
    </section>

    <div class="hud-status"><i class="status-dot" id="statusDot"></i><span id="controllerStatus">鏡頭尚未啟用</span></div>
    <button class="connect-button hud-camera-button" id="connect">啟用鏡頭手指追蹤 <span>＋</span></button>
    <div class="hud-help" id="hudHelp">食指移動準心・快速揮動砍答案</div>
    <div class="hud-streak">BEST STREAK <b id="streak">0</b></div>

    <div class="overlay" id="overlay">
      <div class="overlay-card">
        <div class="home-heading">
          <div class="overlay-icon" id="overlayIcon">🧭</div>
          <div class="overlay-kicker" id="overlayKicker">防災任務小隊出動！</div>
          <h1 id="overlayTitle">防災小英雄</h1>
          <p id="overlayText">認識小隊角色和揮指玩法，再挑選你的挑戰模式！</p>
        </div>

        <section class="home-step guide-step" id="guidePage" aria-label="遊戲角色與玩法介紹">
          <div class="guide-characters">
            <article class="guide-character guide-character--captain">
              <div class="guide-avatar" id="captainAvatar" aria-hidden="true"><span>🥁</span></div>
              <div class="guide-label">小隊長</div>
              <h2>果果</h2>
              <p>伸出食指，準心就會跟著你移動。</p>
            </article>
            <article class="guide-character guide-character--safety">
              <div class="guide-avatar" id="safetyAvatar" aria-hidden="true"><span>🍮</span></div>
              <div class="guide-label">防災夥伴</div>
              <h2>布布</h2>
              <p>背好防災包，跟著布布找出安全物品！</p>
            </article>
            <article class="guide-character guide-character--water">
              <div class="guide-avatar" id="waterAvatar" aria-hidden="true"><span>🛶</span></div>
              <div class="guide-label">水域安全</div>
              <h2>新新</h2>
              <p>玩水穿救生衣；遇到淹水，跟著大人往高處走。</p>
            </article>
            <article class="guide-character guide-character--math">
              <div class="guide-avatar" id="mathAvatar" aria-hidden="true"><span>🎨</span></div>
              <div class="guide-label">數學嚮導</div>
              <h2>小小</h2>
              <p>關卡模式先解題，再切下正確答案！</p>
            </article>
          </div>
          <div class="guide-rules">
            <div><b>🎯</b><span><strong>關卡模式</strong>想出正確答案再切數字</span></div>
            <div><b>🎒</b><span><strong>無盡模式</strong>切防災物品得分，別漏接也別切錯</span></div>
          </div>
          <button class="start-button guide-next" id="toTutorial"><span>跟著果果學玩法</span><b>→</b></button>
          <div class="overlay-foot">攝影機會在選好模式並按下開始後才啟動</div>
        </section>

        <section class="home-step tutorial-page" id="tutorialPage" aria-label="跟著果果學玩法" hidden>
          <div class="tutorial-scene">
            <div class="tutorial-board" aria-hidden="true"><span>🍎</span><span>✋</span><span class="tutorial-target">7</span></div>
            <div class="tutorial-gesture" aria-hidden="true">👆<i></i></div>
          </div>
          <div class="tutorial-dialog">
            <img src="${baseUrl}images/guide-guoguo.png" alt="果果" />
            <div><strong>果果教你玩</strong><p>伸出食指，讓準心跟著手指移動。快速揮過正確答案，就能把它切下來！關卡模式先算答案；無盡模式要切防災物品，漏接或切錯會扣心。</p></div>
          </div>
          <div class="tutorial-actions">
            <button class="back-button" id="backToGuide">← 回角色介紹</button>
            <button class="start-button" id="toModes"><span>選擇遊戲模式</span><b>→</b></button>
          </div>
        </section>

        <section class="home-step mode-step" id="modePage" aria-label="選擇遊戲模式" hidden>
          <section class="campaign-result" id="campaignResult" role="status" hidden>
            <strong id="recordMessage"></strong>
            <div><span>本次通關時間</span><b id="finishTime"></b></div>
            <div><span>最快通關紀錄</span><b id="bestTime"></b></div>
          </section>
          <div class="mode-picker" role="group" aria-label="選擇遊戲模式">
            <button class="mode-choice selected" id="modeLevels" aria-pressed="true"><strong>🧩 關卡模式</strong><span>情境防災數學，隨關卡逐步加快</span></button>
            <button class="mode-choice" id="modeEndless" aria-pressed="false"><strong>🎒 無盡模式</strong><span>切防災物品加分，漏接或切錯會扣心</span></button>
          </div>
          <button class="start-button" id="start"><span>開始關卡模式</span><b>→</b></button>
          <button class="back-button" id="backToTutorial">← 回遊戲教學</button>
          <div class="overlay-foot">按開始後會詢問鏡頭權限 · 影像在本機辨識</div>
        </section>
      </div>
    </div>
    <div class="combo" id="combo"></div>
  </main>
`

const homeBackgroundUrl = new URL(`${baseUrl}images/home-background.png`, document.baseURI).href
document.querySelector<HTMLElement>('#arena')?.style.setProperty('--home-bg-image', `url("${homeBackgroundUrl}")`)

for (const [id, filename] of [
  ['captainAvatar', 'guide-guoguo.png'],
  ['safetyAvatar', 'guide-bubu.png'],
  ['waterAvatar', 'guide-xinxin.png'],
  ['mathAvatar', 'guide-xiaoxiao.png'],
] as const) {
  const avatar = document.querySelector<HTMLElement>(`#${id}`)
  if (!avatar) continue
  const portrait = document.createElement('img')
  portrait.alt = ''
  portrait.hidden = true
  portrait.addEventListener('load', () => { portrait.hidden = false; avatar.classList.add('has-portrait') })
  portrait.src = `${baseUrl}images/${filename}`
  avatar.append(portrait)
}

const guidePage = document.querySelector<HTMLElement>('#guidePage')!
setupDisasterEducation(baseUrl)
renderGameTitle(document.querySelector<HTMLHeadingElement>('#overlayTitle')!, '防災小英雄')
const tutorialPage = document.querySelector<HTMLElement>('#tutorialPage')!
const modePage = document.querySelector<HTMLElement>('#modePage')!
document.querySelector<HTMLButtonElement>('#toTutorial')?.addEventListener('click', () => {
  guidePage.hidden = true
  tutorialPage.hidden = false
})
document.querySelector<HTMLButtonElement>('#toModes')?.addEventListener('click', () => {
  tutorialPage.hidden = true
  modePage.hidden = false
})
document.querySelector<HTMLButtonElement>('#backToGuide')?.addEventListener('click', () => {
  tutorialPage.hidden = true
  guidePage.hidden = false
})
document.querySelector<HTMLButtonElement>('#backToTutorial')?.addEventListener('click', () => {
  modePage.hidden = true
  tutorialPage.hidden = false
})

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
