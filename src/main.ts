import { Game } from './game'
import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')!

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
          <button class="voice-guide-button" id="voiceGuide" type="button">🔊 聽角色語音教學</button>
          <p class="voice-guide-status" id="voiceGuideStatus" aria-live="polite">果果會用語音帶你認識玩法</p>
          <button class="start-button guide-next" id="toModes"><span>角色介紹完成，選擇模式</span><b>→</b></button>
          <div class="overlay-foot">攝影機會在選好模式並按下開始後才啟動</div>
        </section>

        <section class="home-step mode-step" id="modePage" aria-label="選擇遊戲模式" hidden>
          <div class="mode-picker" role="group" aria-label="選擇遊戲模式">
            <button class="mode-choice selected" id="modeLevels" aria-pressed="true"><strong>🧩 關卡模式</strong><span>情境防災數學，隨關卡逐步加快</span></button>
            <button class="mode-choice" id="modeEndless" aria-pressed="false"><strong>🎒 無盡模式</strong><span>切防災物品加分，漏接或切錯會扣心</span></button>
          </div>
          <button class="start-button" id="start"><span>開始關卡模式</span><b>→</b></button>
          <button class="back-button" id="backToGuide">← 回角色介紹</button>
          <div class="overlay-foot">按開始後會詢問鏡頭權限 · 影像在本機辨識</div>
        </section>
      </div>
    </div>
    <div class="combo" id="combo"></div>
  </main>
`

const baseUrl = import.meta.env.BASE_URL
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
const modePage = document.querySelector<HTMLElement>('#modePage')!
const voiceGuideStatus = document.querySelector<HTMLElement>('#voiceGuideStatus')!
const voiceGuideButton = document.querySelector<HTMLButtonElement>('#voiceGuide')!
const guideSpeech = [
  { name: '果果', text: '嗨，我是果果！先把手放在鏡頭前，伸出食指，準心就會跟著你移動。' },
  { name: '布布', text: '我是布布！無盡模式裡，請切防災物品加分；漏掉防災物品，或切到不安全的東西，都會失去一顆心。' },
  { name: '新新', text: '我是新新！玩水要穿救生衣；遇到淹水時，跟著大人往高處走。' },
  { name: '小小', text: '我是小小！關卡模式先算出答案，再用手指快速揮過正確選項。準備好後，選擇關卡或無盡模式，按開始就能玩囉！' },
]
let speakingGuide = false
voiceGuideButton.addEventListener('click', () => {
  if (!('speechSynthesis' in window)) {
    voiceGuideStatus.textContent = '這個瀏覽器不支援語音播放，請查看上方文字教學。'
    return
  }
  if (speakingGuide) {
    window.speechSynthesis.cancel()
    speakingGuide = false
    voiceGuideButton.textContent = '🔊 重播角色語音教學'
    voiceGuideStatus.textContent = '語音教學已停止'
    return
  }
  window.speechSynthesis.cancel()
  speakingGuide = true
  let index = 0
  const speakNext = () => {
    if (index >= guideSpeech.length) {
      speakingGuide = false
      voiceGuideStatus.textContent = '語音教學完成，可以選擇遊戲模式了！'
      voiceGuideButton.textContent = '🔊 重播角色語音教學'
      return
    }
    const line = guideSpeech[index++]
    voiceGuideStatus.textContent = `${line.name}正在說明…`
    const utterance = new SpeechSynthesisUtterance(line.text)
    utterance.lang = 'zh-TW'
    utterance.rate = 0.9
    utterance.pitch = 1.08
    utterance.onend = speakNext
    utterance.onerror = () => {
      speakingGuide = false
      voiceGuideStatus.textContent = '語音播放中斷，請再按一次播放。'
      voiceGuideButton.textContent = '🔊 重播角色語音教學'
    }
    window.speechSynthesis.speak(utterance)
  }
  voiceGuideButton.textContent = '⏹ 停止語音教學'
  speakNext()
})
document.querySelector<HTMLButtonElement>('#toModes')?.addEventListener('click', () => {
  window.speechSynthesis?.cancel()
  speakingGuide = false
  guidePage.hidden = true
  modePage.hidden = false
})
document.querySelector<HTMLButtonElement>('#backToGuide')?.addEventListener('click', () => {
  modePage.hidden = true
  guidePage.hidden = false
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
