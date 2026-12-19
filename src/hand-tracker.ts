import type { HandLandmarker } from '@mediapipe/tasks-vision'

export type FingerPoint = { x: number; y: number }

export class HandTracker {
  private landmarker?: HandLandmarker
  private stream?: MediaStream
  private lastInference = 0

  constructor(private video: HTMLVideoElement) {}

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('此瀏覽器無法使用鏡頭，請改用 HTTPS 的 Chrome 或 Edge。')
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      })
      this.video.srcObject = this.stream
      await this.video.play()
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm',
      )
      const options = {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        },
        runningMode: 'VIDEO' as const,
        numHands: 1,
        minHandDetectionConfidence: 0.65,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      }
      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: { ...options.baseOptions, delegate: 'GPU' },
        })
      } catch {
        this.landmarker = await HandLandmarker.createFromOptions(vision, options)
      }
    } catch (error) {
      this.stop()
      throw new Error(error instanceof Error ? error.message : '無法啟動鏡頭手部追蹤。')
    }
  }

  sample(timestamp: number): FingerPoint | null {
    if (!this.landmarker || this.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || timestamp - this.lastInference < 30) return null
    this.lastInference = timestamp
    const result = this.landmarker.detectForVideo(this.video, timestamp)
    const indexTip = result.landmarks[0]?.[8]
    if (!indexTip) return null
    // Mirror the camera horizontally so moving the hand right moves the cursor right.
    return { x: 1 - indexTip.x, y: indexTip.y }
  }

  stop() {
    this.landmarker?.close()
    this.landmarker = undefined
    this.stream?.getTracks().forEach((track) => track.stop())
    this.stream = undefined
    this.video.srcObject = null
  }
}
