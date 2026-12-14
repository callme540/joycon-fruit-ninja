import type { CompleteJoyConDataPacket } from 'joy-con-webhid'

type UI = {
  canvas: HTMLCanvasElement; arena: HTMLDivElement; startButton: HTMLButtonElement
  overlay: HTMLDivElement; overlayTitle: HTMLHeadingElement; overlayText: HTMLParagraphElement
  overlayIcon: HTMLDivElement; overlayKicker: HTMLDivElement; score: HTMLDivElement
  best: HTMLDivElement; lives: HTMLDivElement; combo: HTMLDivElement; streak: HTMLElement
  crosshair: HTMLDivElement; status: HTMLSpanElement; statusDot: HTMLSpanElement
  connectButton: HTMLButtonElement
}
type Item = { x: number; y: number; vx: number; vy: number; r: number; emoji: string; bomb: boolean; spin: number; hue: number; sliced: boolean }
type TrailPoint = { x: number; y: number; t: number }
type MotionController = {
  device: HIDDevice
  open(): Promise<void>
  enableStandardFullMode(): Promise<void>
  enableIMUMode(): Promise<void>
  addEventListener(type: string, listener: EventListener): void
}

const FRUITS = ['🍉', '🍊', '🍋', '🍍', '🍑', '🍓', '🥝', '🍇']

export class Game {
  private ctx: CanvasRenderingContext2D
  private items: Item[] = []
  private trail: TrailPoint[] = []
  private keys = new Set<string>()
  private running = false
  private score = 0
  private lives = 3
  private bestStreak = 0
  private streak = 0
  private lastSlice = 0
  private lastSpawn = 0
  private lastFrame = 0
  private spawnTimer = 900
  private cursor = { x: 0, y: 0 }
  private pointerDown = false
  private audio?: AudioContext
  private soundOn = true
  private lastButton = false
  private joyCon?: MotionController
  private orientationBase?: { beta: number; gamma: number }
  private calibration = { beta: 0, gamma: 0, samples: 0 }
  private hidButtonDown = false
  private lastLButton = false
  private lastGyroPoint = 0
  private gamepadId = -1
  private width = 0
  private height = 0
  constructor(private ui: UI) {
    this.ctx = ui.canvas.getContext('2d')!
    this.resize()
    ui.best.textContent = String(Number(localStorage.getItem('fruit-best') || 0)).padStart(3, '0')
    ui.startButton.addEventListener('click', () => this.start())
    ui.connectButton.addEventListener('click', () => { void this.connect() })
    document.querySelector('#sound')?.addEventListener('click', (event) => {
      this.soundOn = !this.soundOn
      ;(event.currentTarget as HTMLButtonElement).innerHTML = this.soundOn ? '♫ <span>音效開啟</span>' : '♫ <span>音效關閉</span>'
    })
    window.addEventListener('resize', () => this.resize())
    window.addEventListener('keydown', (e) => { this.keys.add(e.key.toLowerCase()); if (e.code === 'Space') { e.preventDefault(); this.slice() } })
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()))
    ui.canvas.addEventListener('pointerdown', (e) => { this.pointerDown = true; this.setPointer(e); this.slice() })
    window.addEventListener('pointerup', () => { this.pointerDown = false })
    ui.canvas.addEventListener('pointermove', (e) => { const old = { ...this.cursor }; this.setPointer(e); if (this.pointerDown) this.recordTrail(old.x, old.y, this.cursor.x, this.cursor.y) })
    window.addEventListener('gamepadconnected', (e: GamepadEvent) => {
      if (!this.joyCon) this.setConnected(e.gamepad)
    })
    window.addEventListener('gamepaddisconnected', () => { if (!this.joyCon) this.setDisconnected() })
    if ('hid' in navigator) {
      navigator.hid.addEventListener('disconnect', (event: HIDConnectionEvent) => {
        if (event.device !== this.joyCon?.device) return
        this.joyCon = undefined
        this.orientationBase = undefined
        this.hidButtonDown = false
        this.ui.status.textContent = 'Joy-Con 已中斷，重新連線以使用陀螺儀'
        this.ui.statusDot.classList.remove('connected')
        this.ui.connectButton.innerHTML = '連接 Joy-Con 陀螺儀 <span>＋</span>'
      })
    }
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
  private start() {
    this.running = true; this.score = 0; this.lives = 3; this.streak = 0; this.bestStreak = 0; this.items = []; this.trail = []; this.lastSpawn = performance.now(); this.spawnTimer = 600
    this.ui.score.textContent = '000'; this.ui.streak.textContent = '0'; this.updateLives()
    this.ui.overlay.classList.add('hidden'); this.beep(420, 0.08)
  }
  private end() {
    this.running = false
    const best = Math.max(this.score, Number(localStorage.getItem('fruit-best') || 0))
    localStorage.setItem('fruit-best', String(best)); this.ui.best.textContent = String(best).padStart(3, '0')
    this.ui.overlayIcon.textContent = '🍍'; this.ui.overlayKicker.textContent = 'NICE CUT, NINJA'
    this.ui.overlayTitle.textContent = '挑戰結束！'; this.ui.overlayText.textContent = `你切下 ${this.score} 分，最佳連擊 ${this.bestStreak}。再來一局？`
    this.ui.startButton.innerHTML = '<span>再玩一次</span><b>↻</b>'; this.ui.overlay.classList.remove('hidden')
  }
  private loseLife() { this.lives--; this.streak = 0; this.updateLives(); this.beep(140, 0.22); if (this.lives <= 0) this.end() }
  private updateLives() { this.ui.lives.innerHTML = [0, 1, 2].map(i => `<span class="${i >= this.lives ? 'lost' : ''}">♥</span>`).join('') }
  private spawn() {
    const count = Math.random() < 0.28 ? 2 : 1, baseX = this.width * (0.2 + Math.random() * 0.6)
    for (let i = 0; i < count; i++) {
      const bomb = Math.random() < 0.14
      this.items.push({ x: baseX + (i ? 45 : 0), y: this.height + 35, vx: (Math.random() - 0.5) * 2.9, vy: -(8.5 + Math.random() * 3), r: 29 + Math.random() * 5, emoji: bomb ? '💣' : FRUITS[Math.floor(Math.random() * FRUITS.length)], bomb, spin: Math.random() * 0.08 - 0.04, hue: Math.random() * 360, sliced: false })
    }
  }
  private frame(time: number) {
    const dt = Math.min((time - (this.lastFrame || time)) / 16.67, 2); this.lastFrame = time
    this.pollGamepad(dt); this.updateCursor(dt)
    if (this.running) {
      if (time - this.lastSpawn > this.spawnTimer) { this.spawn(); this.lastSpawn = time; this.spawnTimer = Math.max(410, 900 - this.score * 2) }
      for (const item of this.items) { item.x += item.vx * dt; item.y += item.vy * dt; item.vy += 0.22 * dt }
      const missed = this.items.filter(i => i.y > this.height + 50 && !i.sliced && !i.bomb)
      if (missed.length) { this.loseLife(); for (const i of missed) i.sliced = true }
      this.items = this.items.filter(i => i.y < this.height + 70 && !i.sliced)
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
  private pollGamepad(dt: number) {
    if (this.joyCon) return
    const pads = navigator.getGamepads?.() ?? [], pad = this.gamepadId >= 0 ? pads[this.gamepadId] : [...pads].find(Boolean)
    if (!pad) return
    if (this.gamepadId !== pad.index) this.setConnected(pad)
    const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0
    if (Math.abs(x) > 0.16 || Math.abs(y) > 0.16) {
      const old = { ...this.cursor }
      this.cursor.x = Math.max(8, Math.min(this.width - 8, this.cursor.x + x * 10 * dt)); this.cursor.y = Math.max(8, Math.min(this.height - 8, this.cursor.y + y * 10 * dt)); this.moveCrosshair()
      if (this.running && (Math.abs(x) > 0.55 || Math.abs(y) > 0.55)) this.recordTrail(old.x, old.y, this.cursor.x, this.cursor.y)
    }
    const pressed = pad.buttons.some((b, i) => b.pressed && [0, 1, 2, 3, 4, 5, 6, 7, 9].includes(i))
    if (pressed && !this.lastButton) this.slice(); this.lastButton = pressed
  }
  private setConnected(pad: Gamepad) { this.gamepadId = pad.index; this.ui.status.textContent = '已偵測到手把，按連接啟用陀螺儀'; this.ui.statusDot.classList.add('connected') }
  private setDisconnected() { this.gamepadId = -1; this.ui.status.textContent = '等待控制器連線'; this.ui.statusDot.classList.remove('connected') }
  private async connect() {
    if (this.joyCon) {
      this.orientationBase = undefined
      this.calibration = { beta: 0, gamma: 0, samples: 0 }
      this.hidButtonDown = false
      this.ui.status.textContent = '請保持手把不動約半秒，正在重新校準…'
      return
    }
    if (!('hid' in navigator)) {
      this.ui.status.textContent = '此瀏覽器不支援陀螺儀，請用 Chrome 或 Edge'
      this.ui.statusDot.classList.remove('connected')
      return
    }
    try {
      const { JoyConLeft, JoyConRight } = await import('joy-con-webhid')
      const devices = await navigator.hid.requestDevice({
        filters: [
          { vendorId: 0x057e, productId: 0x2006 },
          { vendorId: 0x057e, productId: 0x2007 },
        ],
      })
      const device = devices[0]
      if (!device) return
      const joyCon = device.productId === 0x2006 ? new JoyConLeft(device) : new JoyConRight(device)
      await joyCon.open()
      await joyCon.enableStandardFullMode()
      await joyCon.enableIMUMode()
      this.joyCon = joyCon
      this.orientationBase = undefined
      this.calibration = { beta: 0, gamma: 0, samples: 0 }
      joyCon.addEventListener('hidinput', ((event: CustomEvent<CompleteJoyConDataPacket>) => {
        this.readJoyCon(event.detail)
      }) as EventListener)
      this.ui.status.textContent = 'Joy-Con 已連線，請保持手把不動約半秒校準'
      this.ui.statusDot.classList.add('connected')
      this.ui.connectButton.innerHTML = '重新校準陀螺儀 <span>↻</span>'
    } catch (error) {
      this.ui.status.textContent = error instanceof Error && error.name === 'NotFoundError'
        ? '尚未選取 Joy-Con，請再按一次連接'
        : '連線失敗，請確認藍牙已配對並重試'
      this.ui.statusDot.classList.remove('connected')
    }
  }
  private readJoyCon(report: CompleteJoyConDataPacket) {
    const orientation = report.actualOrientation
    const beta = Number(orientation?.beta), gamma = Number(orientation?.gamma)
    if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return
    if (!this.orientationBase) {
      this.calibration.beta += beta
      this.calibration.gamma += gamma
      this.calibration.samples++
      if (this.calibration.samples < 30) return
      this.orientationBase = {
        beta: this.calibration.beta / this.calibration.samples,
        gamma: this.calibration.gamma / this.calibration.samples,
      }
      this.hidButtonDown = false
      this.ui.status.textContent = '校準完成：傾斜瞄準，按住按鈕揮刀'
      return
    }
    const buttons = report.buttonStatus
    const lPressed = Boolean(buttons.l)
    if (lPressed && !this.lastLButton) {
      this.orientationBase = { beta, gamma }
      this.cursor = { x: this.width / 2, y: this.height / 2 }
      this.moveCrosshair()
      this.hidButtonDown = false
      this.ui.status.textContent = '已定位前方：指向畫面，準心會跟著移動'
    }
    this.lastLButton = lPressed
    const wrap = (value: number) => ((value + 180) % 360 + 360) % 360 - 180
    const mapAngle = (angle: number) => {
      const deadZone = 1.5
      const range = 80
      const magnitude = Math.abs(angle)
      if (magnitude <= deadZone) return 0
      const amount = Math.min(1, (magnitude - deadZone) / (range - deadZone))
      return Math.sign(angle) * amount ** 1.15
    }
    // DeviceOrientation beta is front/back pitch; gamma is left/right roll.
    // Map them to the matching screen axes (the previous mapping crossed them).
    const deltaX = mapAngle(wrap(gamma - this.orientationBase.gamma))
    const deltaY = -mapAngle(wrap(beta - this.orientationBase.beta))
    const old = { ...this.cursor }
    const targetX = this.width / 2 + deltaX * this.width * 0.48
    const targetY = this.height / 2 + deltaY * this.height * 0.48
    this.cursor.x += (targetX - this.cursor.x) * 0.42
    this.cursor.y += (targetY - this.cursor.y) * 0.42
    this.moveCrosshair()

    const pressed = buttons.a || buttons.b || buttons.zl || buttons.zr || buttons.r || buttons.sl || buttons.sr
    const now = performance.now()
    if (this.running && pressed) {
      if (!this.hidButtonDown) this.slice()
      else if (now - this.lastGyroPoint > 12 && Math.hypot(this.cursor.x - old.x, this.cursor.y - old.y) > 1.5) {
        this.recordTrail(old.x, old.y, this.cursor.x, this.cursor.y)
      }
      this.lastGyroPoint = now
    }
    this.hidButtonDown = pressed
  }
  private recordTrail(x1: number, y1: number, x2: number, y2: number) {
    this.trail.push({ x: x1, y: y1, t: performance.now() }, { x: x2, y: y2, t: performance.now() })
    if (this.running) this.hitTest(x1, y1, x2, y2)
  }
  private hitTest(x1: number, y1: number, x2: number, y2: number) {
    const now = performance.now()
    for (const item of this.items) {
      if (item.sliced) continue
      const d = this.segmentDistance(item.x, item.y, x1, y1, x2, y2)
      if (d < item.r + 8) {
        item.sliced = true
        if (item.bomb) { this.loseLife(); this.items = this.items.filter(i => !i.bomb); break }
        this.score += 10; this.streak = now - this.lastSlice < 550 ? this.streak + 1 : 1; this.lastSlice = now; this.bestStreak = Math.max(this.bestStreak, this.streak)
        if (this.streak > 1) { this.score += this.streak * 2; this.ui.combo.textContent = `${this.streak} COMBO!`; this.ui.combo.classList.remove('pop'); void this.ui.combo.offsetWidth; this.ui.combo.classList.add('pop') }
        this.ui.score.textContent = String(this.score).padStart(3, '0'); this.ui.streak.textContent = String(this.bestStreak); this.beep(520 + Math.min(this.streak, 10) * 45, 0.07)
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
      c.shadowColor = item.bomb ? '#ff5e59' : `hsl(${item.hue} 90% 65%)`; c.shadowBlur = 20
      c.font = `${item.r * 2}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(item.emoji, 0, 0); c.restore()
    }
    if (this.trail.length > 1) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'
      for (let i = 1; i < this.trail.length; i++) { const p = this.trail[i], prev = this.trail[i - 1], alpha = Math.max(0, 1 - (time - p.t) / 260); c.beginPath(); c.moveTo(prev.x, prev.y); c.lineTo(p.x, p.y); c.strokeStyle = `rgba(177,255,237,${alpha})`; c.shadowColor = '#77ffe2'; c.shadowBlur = 16; c.lineWidth = 7 * alpha; c.stroke() }
      c.restore()
    }
  }
}
