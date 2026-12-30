import { HandTracker } from './hand-tracker'
import { safetyBank } from './safety-bank'
import { renderGameTitle } from './game-title'

type UI = {
  canvas: HTMLCanvasElement; arena: HTMLElement; startButton: HTMLButtonElement
  overlay: HTMLDivElement; overlayTitle: HTMLHeadingElement; overlayText: HTMLParagraphElement
  overlayIcon: HTMLDivElement; overlayKicker: HTMLDivElement; score: HTMLDivElement
  best: HTMLDivElement; lives: HTMLDivElement; combo: HTMLDivElement; streak: HTMLElement
  crosshair: HTMLDivElement; status: HTMLSpanElement; statusDot: HTMLSpanElement
  connectButton: HTMLButtonElement
  camera: HTMLVideoElement
  sceneLabel: HTMLDivElement; questionText: HTMLParagraphElement
  questionPanel: HTMLElement; modeBadge: HTMLDivElement; hudHelp: HTMLDivElement
  levelModeButton: HTMLButtonElement; endlessModeButton: HTMLButtonElement
}
type Item = { x: number; y: number; vx: number; vy: number; r: number; emoji: string; answer?: number; label?: string; correct: boolean; safe: boolean; tag: string; spin: number; hue: number; sliced: boolean }
type TrailPoint = { x: number; y: number; t: number }
type Challenge = { scene: string; prompt: string; answer: number; emoji: string; tip: string; options?: string[] }
type GameMode = 'levels' | 'endless'

export class Game {
  private ctx: CanvasRenderingContext2D
  private items: Item[] = []
  private trail: TrailPoint[] = []
  private keys = new Set<string>()
  private running = false
  private score = 0
  private lives = 7
  private bestStreak = 0
  private streak = 0
  private mode: GameMode = 'levels'
  private level = 1
  private levelProgress = 0
  private safeHits = 0
  private endlessWaves = 0
  private campaignComplete = false
  private campaignStartedAt = 0
  private readonly elapsedDisplay = document.querySelector<HTMLElement>('#elapsedTime')!
  private readonly bestTimeKey = 'disaster-campaign-best-ms'
  private formatTime(ms: number) {
    const hundredths = Math.floor(ms / 10)
    const minutes = Math.floor(hundredths / 6000)
    const seconds = Math.floor(hundredths / 100) % 60
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(hundredths % 100).padStart(2, '0')}`
  }
  private getBestTime(): number | null {
    try {
      const value = Number(localStorage.getItem(this.bestTimeKey))
      return Number.isFinite(value) && value > 0 ? value : null
    } catch { return null }
  }
  private showCampaignResult() {
    const result = document.querySelector<HTMLElement>('#campaignResult')!
    const elapsed = Math.max(1, Math.floor(performance.now() - this.campaignStartedAt))
    const previous = this.getBestTime()
    const improved = previous === null || elapsed < previous
    if (improved) {
      try { localStorage.setItem(this.bestTimeKey, String(elapsed)) } catch { /* Storage may be unavailable. */ }
    }
    document.querySelector<HTMLElement>('#recordMessage')!.textContent = improved
      ? previous === null ? '🏆 首次通關紀錄！' : '🏆 刷新紀錄！'
      : '⭐ 恭喜通關！'
    document.querySelector<HTMLElement>('#finishTime')!.textContent = this.formatTime(elapsed)
    document.querySelector<HTMLElement>('#bestTime')!.textContent = this.formatTime(improved ? elapsed : previous!)
    result.classList.toggle('new-record', improved)
    result.hidden = false
  }
  private cameraStarting = false
  private readonly questionsPerLevel = 5
  private readonly maxLevel = 5
  private bankOrder: number[][] = []
  private lastSlice = 0
  private lastFrame = 0
  private cursor = { x: 0, y: 0 }
  private pointerDown = false
  private audio?: AudioContext
  private soundOn = true
  private music = new Audio(`${import.meta.env.BASE_URL}audio/background.wav`)
  private countdownActive = false
  private handTracker?: HandTracker
  private lastHandPoint?: { x: number; y: number; time: number }
  private challenge?: Challenge
  private choices: number[] = []
  private challengeResolved = true
  private nextQuestionAt = 0
  private transitionUntil = 0
  private transitionPanel?: HTMLDivElement
  private feedback(correct: boolean) {
    const panel = document.createElement('div')
    panel.className = `answer-feedback ${correct ? 'correct' : 'incorrect'}`
    panel.textContent = correct ? '⭐ 答對了！' : '💡 再接再厲！'
    panel.setAttribute('role', 'status')
    this.ui.arena.append(panel)
    window.setTimeout(() => panel.remove(), 1100)
    const notes = correct ? [523, 659, 784] : [330, 262]
    notes.forEach((note, index) => window.setTimeout(() => this.beep(note, 0.16), index * 110))
  }
  private beginTransition() {
    this.transitionUntil = performance.now() + 4400
    const panel = document.createElement('div')
    panel.className = 'level-transition'
    panel.setAttribute('role', 'status')
    const portrait = document.createElement('img')
    portrait.src = `${import.meta.env.BASE_URL}images/guide-guoguo.png`
    portrait.alt = ''
    const message = document.createElement('div')
    const title = document.createElement('strong')
    title.textContent = `第 ${this.level - 1} 關完成！`
    const copy = document.createElement('p')
    copy.textContent = `果果：做得好！下一關是第 ${this.level} 關，準備伸出食指！`
    const count = document.createElement('b')
    count.className = 'transition-count'
    message.append(title, copy, count)
    panel.append(portrait, message)
    this.ui.arena.append(panel)
    this.transitionPanel = panel
  }
  private speakerIndex = 0
  private showSpeaker() {
    const speakers = [
      ['果果', 'guide-guoguo.png'], ['布布', 'guide-bubu.png'],
      ['新新', 'guide-xinxin.png'], ['小小', 'guide-xiaoxiao.png'],
    ]
    const [name, image] = speakers[this.speakerIndex++ % speakers.length]
    const portrait = document.querySelector<HTMLImageElement>('#questionPortrait')
    if (portrait) portrait.src = `${import.meta.env.BASE_URL}images/${image}`
    const speaker = document.querySelector<HTMLElement>('#questionSpeaker')
    if (speaker) speaker.textContent = name
  }
  private width = 0
  private height = 0
  constructor(private ui: UI) {
    this.music.loop = true
    this.music.volume = 0.22
    const unlockMusic = () => {
      if (this.soundOn) void this.music.play().catch(() => {})
    }
    window.addEventListener('pointerdown', unlockMusic, { once: true })
    window.addEventListener('keydown', unlockMusic, { once: true })
    this.ctx = ui.canvas.getContext('2d')!
    this.resize()
    ui.best.textContent = String(Number(localStorage.getItem('fruit-best') || 0)).padStart(3, '0')
    ui.startButton.addEventListener('click', () => this.start())
    ui.levelModeButton.addEventListener('click', () => this.selectMode('levels'))
    ui.endlessModeButton.addEventListener('click', () => this.selectMode('endless'))
    ui.connectButton.addEventListener('click', () => { void this.toggleCamera() })
    document.querySelector('#sound')?.addEventListener('click', (event) => {
      this.soundOn = !this.soundOn
      if (this.soundOn) void this.music.play().catch(() => {})
      else this.music.pause()
      ;(event.currentTarget as HTMLButtonElement).innerHTML = this.soundOn ? '♫ <span>音效開啟</span>' : '♫ <span>音效關閉</span>'
    })
    window.addEventListener('resize', () => this.resize())
    window.addEventListener('keydown', (e) => { this.keys.add(e.key.toLowerCase()); if (e.code === 'Space') { e.preventDefault(); this.slice() } })
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()))
    ui.canvas.addEventListener('pointerdown', (e) => { this.pointerDown = true; this.setPointer(e); this.slice() })
    window.addEventListener('pointerup', () => { this.pointerDown = false })
    ui.canvas.addEventListener('pointermove', (e) => { const old = { ...this.cursor }; this.setPointer(e); if (this.pointerDown) this.recordTrail(old.x, old.y, this.cursor.x, this.cursor.y) })
    requestAnimationFrame((t) => this.frame(t))
  }
  private resize() {
    const rect = this.ui.arena.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2)
    this.width = rect.width; this.height = rect.height
    this.ui.canvas.width = Math.round(rect.width * dpr); this.ui.canvas.height = Math.round(rect.height * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (!this.cursor.x) this.cursor = { x: this.width / 2, y: this.height / 2 }
    this.moveCrosshair()
  }
  private setPointer(e: PointerEvent) { const r = this.ui.canvas.getBoundingClientRect(); this.cursor = { x: e.clientX - r.left, y: e.clientY - r.top }; this.moveCrosshair() }
  private moveCrosshair() { this.ui.crosshair.style.transform = `translate(${this.cursor.x}px, ${this.cursor.y}px)` }
  private selectMode(mode: GameMode) {
    if (this.running) return
    document.querySelector<HTMLElement>('#campaignResult')!.hidden = true
    this.mode = mode
    const isLevels = mode === 'levels'
    this.ui.levelModeButton.classList.toggle('selected', isLevels)
    this.ui.levelModeButton.setAttribute('aria-pressed', String(isLevels))
    this.ui.endlessModeButton.classList.toggle('selected', !isLevels)
    this.ui.endlessModeButton.setAttribute('aria-pressed', String(!isLevels))
    this.ui.startButton.innerHTML = `<span>${isLevels ? '開始關卡模式' : '開始無盡模式'}</span><b>→</b>`
    this.ui.modeBadge.textContent = isLevels ? '關卡模式' : '無盡模式'
    this.ui.questionPanel.classList.remove('hidden')
    this.ui.hudHelp.textContent = isLevels ? '食指移動準心・揮動砍正確答案' : '砍防災物品加分・砍一般物品扣心'
    if (!this.handTracker) {
      renderGameTitle(this.ui.overlayTitle, '防災小英雄')
      this.ui.overlayKicker.textContent = 'DISASTER PREP · MATH'
      this.ui.overlayIcon.textContent = '🧭'
    }
    this.ui.startButton.disabled = false
    this.ui.startButton.innerHTML = `<span>開始${isLevels ? '關卡' : '無盡'}模式</span><b>→</b>`
    this.ui.overlayText.textContent = this.handTracker
      ? isLevels ? '鏡頭已就緒。砍中防災數學題的正確答案，答對累積關卡進度。' : '鏡頭已就緒。切防災物品得分，切一般物品會失去一顆心。'
      : isLevels ? '先啟用鏡頭，再用食指砍中防災情境數學題的正確答案。' : '先啟用鏡頭，再切防災物品得分並避開一般物品。'
  }
  private currentGravity() {
    return this.mode === 'levels'
      ? Math.min(0.25, 0.07 + (this.level - 1) * 0.02)
      : Math.min(0.25, 0.07 + Math.floor(this.endlessWaves / 2) * 0.014)
  }
  private cameraIsReady() {
    const stream = this.ui.camera.srcObject
    return Boolean(this.handTracker && stream instanceof MediaStream && stream.getVideoTracks().some(track => track.readyState === 'live') && this.ui.camera.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA)
  }
  private async start() {
    if (this.running || this.cameraStarting || this.countdownActive) return
    if (!this.cameraIsReady()) {
      this.cameraStarting = true
      this.ui.startButton.disabled = true
      renderGameTitle(this.ui.overlayTitle, '正在啟動鏡頭…')
      this.ui.overlayText.textContent = '請在瀏覽器視窗允許鏡頭存取，接著會直接進入遊戲。'
      const ready = await this.enableCamera()
      this.cameraStarting = false
      if (!ready || !this.cameraIsReady()) {
        renderGameTitle(this.ui.overlayTitle, '鏡頭尚未啟用')
        this.ui.overlayText.textContent = `${this.ui.status.textContent} 請允許鏡頭後再試一次。`
        this.ui.startButton.innerHTML = `<span>重試並開始${this.mode === 'levels' ? '關卡' : '無盡'}模式</span><b>↻</b>`
        this.ui.startButton.disabled = false
        return
      }
    }
    this.countdownActive = true
    const countdown = document.createElement('div')
    countdown.className = 'game-countdown'
    countdown.setAttribute('role', 'status')
    this.ui.arena.append(countdown)
    this.ui.overlay.classList.add('hidden')
    for (const label of ['準備好了嗎？', '3', '2', '1', '開始！']) {
      countdown.textContent = label
      if (this.soundOn) this.beep(label === '開始！' ? 660 : 440, 0.1)
      await new Promise(resolve => window.setTimeout(resolve, label === '準備好了嗎？' ? 900 : 650))
    }
    countdown.remove()
    this.countdownActive = false
    document.querySelector<HTMLElement>('#campaignResult')!.hidden = true
    document.querySelector<HTMLElement>('#campaignClock')!.hidden = this.mode !== 'levels'
    this.campaignStartedAt = performance.now()
    this.running = true; this.score = 0; this.lives = 7; this.streak = 0; this.bestStreak = 0; this.lastSlice = 0; this.items = []; this.trail = []; this.nextQuestionAt = 0; this.level = 1; this.levelProgress = 0; this.safeHits = 0; this.campaignComplete = false
    this.endlessWaves = 0
    this.bankOrder = []
    this.ui.score.textContent = '000'; this.ui.streak.textContent = '0'; this.updateLives()
    if (this.mode === 'levels') this.prepareChallenge()
    else this.spawnEndlessWave()
    this.ui.arena.classList.remove('home-screen')
    this.ui.overlay.classList.add('hidden'); this.beep(420, 0.08)
  }
  private end() {
    this.transitionPanel?.remove()
    this.transitionUntil = 0
    this.running = false
    document.querySelector<HTMLElement>('#campaignClock')!.hidden = true
    if (this.mode === 'levels' && this.campaignComplete) this.showCampaignResult()
    this.items = []
    this.nextQuestionAt = 0
    this.handTracker?.stop()
    this.handTracker = undefined
    this.ui.camera.classList.remove('active')
    this.ui.status.textContent = '鏡頭已關閉'
    this.ui.statusDot.classList.remove('connected')
    this.ui.connectButton.innerHTML = '啟用鏡頭手指追蹤 <span>＋</span>'
    this.ui.arena.classList.add('home-screen')
    document.querySelector<HTMLElement>('#guidePage')!.hidden = true
    document.querySelector<HTMLElement>('#tutorialPage')!.hidden = true
    document.querySelector<HTMLElement>('#modePage')!.hidden = false
    const best = Math.max(this.score, Number(localStorage.getItem('fruit-best') || 0))
    localStorage.setItem('fruit-best', String(best)); this.ui.best.textContent = String(best).padStart(3, '0')
    this.ui.overlayIcon.textContent = this.mode === 'levels' ? '🧭' : '🎒'
    this.ui.overlayKicker.textContent = this.campaignComplete ? 'TRAINING COMPLETE' : this.mode === 'levels' ? `LEVEL ${this.level} · DISASTER MATH` : 'ENDLESS · SUPPLY CHECK'
    renderGameTitle(this.ui.overlayTitle, this.campaignComplete ? '防災訓練全通關！' : this.mode === 'levels' ? '關卡挑戰結束' : '無盡挑戰結束')
    this.ui.overlayText.textContent = this.mode === 'endless'
      ? `你切中 ${this.safeHits} 件防災物品，獲得 ${this.score} 分。再挑戰一次？`
      : this.campaignComplete
        ? `完成全部 ${this.maxLevel} 關，答對 ${Math.floor(this.score / 10)} 題！`
        : `你答對 ${Math.floor(this.score / 10)} 題，最佳連擊 ${this.bestStreak}。再挑戰一次？`
    this.ui.startButton.innerHTML = `<span>再玩一次 · ${this.mode === 'levels' ? '關卡' : '無盡'}模式</span><b>↻</b>`; this.ui.startButton.disabled = false; this.ui.overlay.classList.remove('hidden')
  }
  private loseLife() { this.lives--; this.streak = 0; this.updateLives(); this.beep(140, 0.22); if (this.lives <= 0) this.end() }
  private updateLives() { this.ui.lives.innerHTML = Array.from({ length: 7 }, (_, i) => `<span class="${i >= this.lives ? 'lost' : ''}">♥</span>`).join('') }
  private createChallenge(): Challenge {
    if (this.levelProgress < 3) {
      if (!this.bankOrder[this.level - 1]) {
        this.bankOrder[this.level - 1] = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5)
      }
      const entry = safetyBank[this.level - 1][this.bankOrder[this.level - 1][this.levelProgress]]
      return { ...entry, answer: 0, emoji: '📚' }
    }
    const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
    const boost = Math.floor((this.level - 1) / 2)
    const questions: Array<() => Challenge> = [
      () => {
        const teams = randomInt(2, 4 + boost), bottles = randomInt(2, 3 + Math.floor(boost / 2))
        return { scene: '地震避難準備', prompt: `${teams} 個避難小隊，每隊準備 ${bottles} 瓶飲用水，一共需要幾瓶？`, answer: teams * bottles, emoji: '💧', tip: '平時可為家中每個人準備飲水與簡易避難包。' }
      },
      () => {
        const families = randomInt(3, 5 + boost), each = randomInt(2, 3 + Math.floor(boost / 2)), total = families * each
        return { scene: '淹水避難所', prompt: `避難所收到 ${total} 份乾糧，平均分給 ${families} 組家庭，每組幾份？`, answer: each, emoji: '🥫', tip: '淹水時不要涉水穿越，應依指示往安全高處移動。' }
      },
      () => {
        const stored = randomInt(30, 50 + this.level * 3), used = randomInt(5, 15 + this.level)
        return { scene: '颱風防災箱', prompt: `防災箱有 ${stored} 顆電池，停電時用掉 ${used} 顆，還剩幾顆？`, answer: stored - used, emoji: '🔋', tip: '停電時使用手電筒，避免用明火照明。' }
      },
      () => {
        const first = randomInt(15, 30 + this.level * 3), second = randomInt(10, 20 + this.level * 2)
        return { scene: '火災避難演練', prompt: `集合點已到 ${first} 位同學，又來了 ${second} 位，現在共有幾位？`, answer: first + second, emoji: '🧯', tip: '火災逃生時用低姿勢避開濃煙，也不要搭電梯。' }
      },
      () => {
        const packs = randomInt(2, 4 + boost), bandages = randomInt(3, 4 + Math.floor(boost / 2))
        return { scene: '防災急救包', prompt: `${packs} 個急救包，每包放 ${bandages} 片紗布，一共要準備幾片？`, answer: packs * bandages, emoji: '🩹', tip: '急救包要放在容易拿取的地方，並定期檢查用品期限。' }
      },
    ]
    return questions[Math.floor(Math.random() * questions.length)]()
  }
  private prepareChallenge() {
    this.showSpeaker()
    this.challenge = this.createChallenge()
    this.challengeResolved = false
    this.ui.modeBadge.textContent = `第 ${this.level} 關`
    this.ui.sceneLabel.textContent = `第 ${this.level} 關 · 第 ${this.levelProgress + 1}/${this.questionsPerLevel} 題 · ${this.challenge.scene}`
    this.ui.questionText.textContent = this.challenge.prompt
    if (this.challenge.options) {
      this.choices = [0, 1, 2].sort(() => Math.random() - 0.5)
      this.spawnChoices()
      return
    }
    const values = new Set([this.challenge.answer])
    while (values.size < 3) {
      const offset = Math.floor(Math.random() * 9) - 4
      const value = this.challenge.answer + (offset === 0 ? 5 : offset)
      if (value >= 0) values.add(value)
    }
    this.choices = [...values].sort(() => Math.random() - 0.5)
    this.spawnChoices()
  }
  private spawnChoices() {
    if (!this.challenge) return
    const radius = Math.min(82, Math.max(42, this.width * 0.15))
    const spacing = Math.min(300, Math.max(radius * 2 + 20, this.width * 0.26))
    this.items = this.choices.map((answer, index) => {
      const arcHeight = this.height * (0.48 + Math.random() * 0.1)
      const x = Math.max(radius + 8, Math.min(this.width - radius - 8, this.width / 2 + (index - 1) * spacing))
      return {
        x, y: this.height + 50,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -Math.sqrt(2 * this.currentGravity() * arcHeight),
        r: radius + Math.random() * 4,
        emoji: this.challenge!.emoji,
        answer,
        label: this.challenge!.options?.[answer],
        correct: answer === this.challenge!.answer,
        safe: true,
        tag: '答案',
        spin: Math.random() * 0.04 - 0.02,
        hue: Math.random() * 360,
        sliced: false,
      }
    })
  }
  private spawnEndlessWave() {
    this.showSpeaker()
    this.ui.sceneLabel.textContent = '無盡模式 · 防災物品辨識'
    this.ui.questionText.textContent = '切中防災物品得分，避開一般物品，也別漏接防災物品！'
    this.endlessWaves++
    const safeGoods = [
      { emoji: '💧', tag: '防災物品', safe: true },
      { emoji: '🔦', tag: '防災物品', safe: true },
      { emoji: '📻', tag: '防災物品', safe: true },
      { emoji: '🩹', tag: '防災物品', safe: true },
      { emoji: '🥫', tag: '防災物品', safe: true },
    ]
    const otherGoods = [
      { emoji: '🎮', tag: '一般物品', safe: false },
      { emoji: '🧸', tag: '一般物品', safe: false },
      { emoji: '🍰', tag: '一般物品', safe: false },
      { emoji: '🪴', tag: '一般物品', safe: false },
      { emoji: '🎈', tag: '一般物品', safe: false },
    ]
    const count = Math.random() < 0.5 ? 2 : 3
    const goods = [
      ...Array.from({ length: count - 1 }, () => safeGoods[Math.floor(Math.random() * safeGoods.length)]),
      otherGoods[Math.floor(Math.random() * otherGoods.length)],
    ].sort(() => Math.random() - 0.5)
    const radius = Math.min(82, Math.max(42, this.width * 0.15))
    const spacing = Math.min(300, Math.max(radius * 2 + 20, this.width * 0.26))
    this.items = goods.map((good, index) => {
      const arcHeight = this.height * (0.48 + Math.random() * 0.1)
      return {
        x: Math.max(radius + 8, Math.min(this.width - radius - 8, this.width / 2 + (index - (count - 1) / 2) * spacing)),
        y: this.height + 50,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -Math.sqrt(2 * this.currentGravity() * arcHeight),
        r: radius + Math.random() * 4,
        emoji: good.emoji,
        correct: good.safe,
        safe: good.safe,
        tag: good.tag,
        spin: Math.random() * 0.04 - 0.02,
        hue: good.safe ? 130 : 35,
        sliced: false,
      }
    })
  }
  private resolveEndlessItem(item: Item) {
    if (item.sliced) return
    item.sliced = true
    if (item.safe) {
      this.score += 10
      this.safeHits++
      this.streak++
      this.bestStreak = Math.max(this.bestStreak, this.streak)
      this.ui.score.textContent = String(this.score).padStart(3, '0')
      this.ui.streak.textContent = String(this.bestStreak)
      this.ui.hudHelp.textContent = '防災物品 +10 分！'
      this.beep(610, 0.1)
    } else {
      this.streak = 0
      this.ui.hudHelp.textContent = '一般物品，扣一顆心！'
      this.loseLife()
    }
  }
  private resolveChallenge(correct: boolean) {
    if (this.challengeResolved || !this.challenge) return
    this.challengeResolved = true
    this.items = []
    this.feedback(correct)
    if (correct) {
      this.score += 10
      this.levelProgress++
      this.streak = this.lastSlice > 0 && performance.now() - this.lastSlice < 2500 ? this.streak + 1 : 1
      this.lastSlice = performance.now()
      this.bestStreak = Math.max(this.bestStreak, this.streak)
      if (this.streak > 1) {
        this.ui.combo.textContent = `${this.streak} 題連對！`
        this.ui.combo.classList.remove('pop'); void this.ui.combo.offsetWidth; this.ui.combo.classList.add('pop')
      }
      this.ui.score.textContent = String(this.score).padStart(3, '0')
      this.ui.streak.textContent = String(this.bestStreak)
      if (this.levelProgress >= this.questionsPerLevel) {
        if (this.level >= this.maxLevel) {
          this.campaignComplete = true
          this.end()
          return
        }
        this.level++
        this.levelProgress = 0
        this.beginTransition()
        this.ui.modeBadge.textContent = `第 ${this.level} 關`
        this.ui.questionText.textContent = `本關完成！進入第 ${this.level} 關，拋落速度會提高。防災小知識：${this.challenge.tip}`
      } else {
      this.ui.questionText.textContent = `答對了！答案是 ${this.challenge.options?.[this.challenge.answer] ?? this.challenge.answer}。防災小知識：${this.challenge.tip}`
      }
      this.beep(610, 0.1)
    } else {
      this.streak = 0
      this.loseLife()
      this.ui.questionText.textContent = `正確答案是 ${this.challenge.options?.[this.challenge.answer] ?? this.challenge.answer}。防災小知識：${this.challenge.tip}`
    }
    if (this.running) this.nextQuestionAt = this.transitionUntil || performance.now() + 1600
  }
  private frame(time: number) {
    const dt = Math.min((time - (this.lastFrame || time)) / 16.67, 2); this.lastFrame = time
    this.updateHandCursor(time); this.updateCursor(dt)
    if (this.running) {
      if (this.mode === 'levels') {
        this.elapsedDisplay.textContent = this.formatTime(Math.max(0, time - this.campaignStartedAt))
      }
      if (this.transitionUntil && this.transitionPanel) {
        const remaining = Math.max(0, Math.ceil((this.transitionUntil - time) / 1000))
        const count = this.transitionPanel.querySelector('.transition-count')
        if (count) count.textContent = remaining ? `準備倒數 ${remaining}` : '開始！'
        if (!remaining) {
          this.transitionPanel.remove()
          this.transitionPanel = undefined
          this.transitionUntil = 0
        }
      }
      if (this.nextQuestionAt && time >= this.nextQuestionAt) {
        this.nextQuestionAt = 0
        if (this.mode === 'levels') this.prepareChallenge()
        else this.spawnEndlessWave()
      }
      for (const item of this.items) { item.x += item.vx * dt; item.y += item.vy * dt; item.vy += this.currentGravity() * dt }
      if (this.mode === 'levels') {
        const unanswered = this.items.some(i => i.y > this.height + 50 && !i.sliced)
        const allGone = this.items.every(i => i.y > this.height + 50 || i.sliced)
        if (unanswered && allGone && !this.challengeResolved) this.resolveChallenge(false)
      } else {
        const missedSafe = this.items.filter(i => i.safe && i.y > this.height + 50 && !i.sliced)
        for (const item of missedSafe) {
          item.sliced = true
          this.ui.hudHelp.textContent = '漏掉防災物品，扣一顆心！'
          this.loseLife()
          if (!this.running) break
        }
      }
      this.items = this.items.filter(i => i.y < this.height + 70 && !i.sliced)
      if (this.running && this.mode === 'endless' && this.items.length === 0 && this.nextQuestionAt === 0) this.nextQuestionAt = time + 500
    }
    this.trail = this.trail.filter(p => time - p.t < 260)
    this.draw(time); requestAnimationFrame((t) => this.frame(t))
  }
  private updateCursor(dt: number) {
    let dx = 0, dy = 0
    if (this.keys.has('arrowleft') || this.keys.has('a')) dx--
    if (this.keys.has('arrowright') || this.keys.has('d')) dx++
    if (this.keys.has('arrowup') || this.keys.has('w')) dy--
    if (this.keys.has('arrowdown') || this.keys.has('s')) dy++
    this.cursor.x = Math.max(8, Math.min(this.width - 8, this.cursor.x + dx * 7 * dt)); this.cursor.y = Math.max(8, Math.min(this.height - 8, this.cursor.y + dy * 7 * dt))
    if (dx || dy) this.moveCrosshair()
  }
  private async enableCamera() {
    this.ui.status.textContent = '正在啟動鏡頭與手部辨識…'
    this.ui.connectButton.disabled = true
    try {
      const tracker = new HandTracker(this.ui.camera)
      await tracker.start()
      this.handTracker = tracker
      this.lastHandPoint = undefined
      this.ui.camera.classList.add('active')
      this.ui.status.textContent = '鏡頭就緒：伸出食指移動準心'
      this.ui.statusDot.classList.add('connected')
      this.ui.connectButton.innerHTML = '關閉鏡頭 <span>×</span>'
      return true
    } catch (error) {
      this.ui.status.textContent = error instanceof Error ? error.message : '無法啟用鏡頭，請檢查權限後重試。'
      this.ui.statusDot.classList.remove('connected')
      return false
    } finally {
      this.ui.connectButton.disabled = false
    }
  }
  private async toggleCamera() {
    if (!this.handTracker) {
      await this.enableCamera()
      return
    }
    this.handTracker.stop()
    this.handTracker = undefined
    this.lastHandPoint = undefined
    this.ui.camera.classList.remove('active')
    this.ui.status.textContent = '鏡頭已關閉'
    this.ui.statusDot.classList.remove('connected')
    this.ui.connectButton.innerHTML = '啟用鏡頭手指追蹤 <span>＋</span>'
    if (this.running) {
      this.running = false
      this.ui.arena.classList.add('home-screen')
      renderGameTitle(this.ui.overlayTitle, '鏡頭已關閉')
      this.ui.overlayText.textContent = '選擇模式並按開始，即可重新啟用鏡頭。'
      this.ui.startButton.innerHTML = `<span>開始${this.mode === 'levels' ? '關卡' : '無盡'}模式</span><b>→</b>`
      this.ui.overlay.classList.remove('hidden')
    }
  }
  private updateHandCursor(time: number) {
    if (!this.handTracker) return
    const point = this.handTracker.sample(time)
    if (!point) {
      if (this.lastHandPoint && time - this.lastHandPoint.time > 250) this.lastHandPoint = undefined
      return
    }
    const previous = this.lastHandPoint
    const old = { ...this.cursor }
    const videoWidth = this.ui.camera.videoWidth
    const videoHeight = this.ui.camera.videoHeight
    let targetX = point.x * this.width
    let targetY = point.y * this.height
    if (videoWidth && videoHeight) {
      const scale = Math.max(this.width / videoWidth, this.height / videoHeight)
      const renderedWidth = videoWidth * scale
      const renderedHeight = videoHeight * scale
      targetX = point.x * renderedWidth - (renderedWidth - this.width) / 2
      targetY = point.y * renderedHeight - (renderedHeight - this.height) / 2
    }
    this.cursor.x += (targetX - this.cursor.x) * 0.72
    this.cursor.y += (targetY - this.cursor.y) * 0.72
    this.cursor.x = Math.max(8, Math.min(this.width - 8, this.cursor.x))
    this.cursor.y = Math.max(8, Math.min(this.height - 8, this.cursor.y))
    this.moveCrosshair()
    if (previous) {
      const elapsed = time - previous.time
      const distance = Math.hypot(this.cursor.x - old.x, this.cursor.y - old.y)
      if (this.running && elapsed <= 140 && distance / Math.max(elapsed / 1000, 0.001) > 430) {
        this.recordTrail(old.x, old.y, this.cursor.x, this.cursor.y)
      }
    }
    this.lastHandPoint = { x: this.cursor.x, y: this.cursor.y, time }
  }
  private recordTrail(x1: number, y1: number, x2: number, y2: number) {
    this.trail.push({ x: x1, y: y1, t: performance.now() }, { x: x2, y: y2, t: performance.now() })
    if (this.running) this.hitTest(x1, y1, x2, y2)
  }
  private hitTest(x1: number, y1: number, x2: number, y2: number) {
    for (const item of this.items) {
      if (item.sliced) continue
      const d = this.segmentDistance(item.x, item.y, x1, y1, x2, y2)
      if (d < item.r + 22) {
        if (this.mode === 'levels') {
          if (this.challengeResolved) return
          this.resolveChallenge(item.correct)
        } else {
          this.resolveEndlessItem(item)
        }
        break
      }
    }
  }
  private segmentDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
    const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l)) : 0
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
  }
  private slice() { if (!this.running) return; const x = this.cursor.x, y = this.cursor.y; this.recordTrail(x - 20, y + 20, x + 20, y - 20) }
  private beep(freq: number, duration: number) {
    if (!this.soundOn) return
    try { this.audio ??= new AudioContext(); const osc = this.audio.createOscillator(), gain = this.audio.createGain(); osc.frequency.value = freq; osc.type = 'sine'; gain.gain.setValueAtTime(0.06, this.audio.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, this.audio.currentTime + duration); osc.connect(gain); gain.connect(this.audio.destination); osc.start(); osc.stop(this.audio.currentTime + duration) } catch { /* Audio is optional. */ }
  }
  private draw(time: number) {
    const c = this.ctx; c.clearRect(0, 0, this.width, this.height)
    for (const item of this.items) {
      c.save(); c.translate(item.x, item.y); c.rotate(Math.sin(time / 200) * item.spin * 10)
      c.shadowColor = `hsl(${item.hue} 90% 65%)`; c.shadowBlur = 20
      c.font = `${item.r * 1.72}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(item.emoji, 0, -9)
      const labelY = item.r * 0.55, label = item.label ?? (item.answer === undefined ? item.tag : String(item.answer))
      const fontSize = item.label ? Math.min(34, Math.max(22, this.width / 48)) : item.answer === undefined ? 28 : 48
      c.font = `900 ${fontSize}px Manrope, "Noto Sans TC", sans-serif`
      const maxWidth = Math.max(90, Math.min(item.r * 2.05, this.width / 3 - 12))
      const lines: string[] = []
      let line = ''
      for (const char of Array.from(label)) {
        if (line && c.measureText(line + char).width > maxWidth - 24) { lines.push(line); line = '' }
        line += char
      }
      if (line) lines.push(line)
      const lineHeight = fontSize * 1.18
      const labelWidth = Math.max(60, ...lines.map(text => c.measureText(text).width + 24))
      const labelHeight = lines.length * lineHeight + 14
      c.shadowBlur = 0; c.fillStyle = 'rgba(20,32,61,.96)'; c.beginPath(); c.roundRect(-labelWidth / 2, labelY - labelHeight / 2, labelWidth, labelHeight, 18); c.fill()
      c.fillStyle = '#fff'; lines.forEach((text, index) => c.fillText(text, 0, labelY + (index - (lines.length - 1) / 2) * lineHeight)); c.restore()
    }
    if (this.trail.length > 1) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'
      for (let i = 1; i < this.trail.length; i++) { const p = this.trail[i], prev = this.trail[i - 1], alpha = Math.max(0, 1 - (time - p.t) / 260); c.beginPath(); c.moveTo(prev.x, prev.y); c.lineTo(p.x, p.y); c.strokeStyle = `rgba(177,255,237,${alpha})`; c.shadowColor = '#77ffe2'; c.shadowBlur = 16; c.lineWidth = 7 * alpha; c.stroke() }
      c.restore()
    }
  }
}
