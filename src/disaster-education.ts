const sources = [
  { name: '中央氣象署 · 互動式地震避難指南', url: 'https://scweb.cwa.gov.tw/webdata/PDF/Earthquake_precautions/' },
  { name: '內政部消防署 · 火場應變與逃生要訣', url: 'https://www.nfa.gov.tw/cht/index.php?article_id=20255&code=list&flag=detail&ids=1468' },
  { name: '全民防災 e 點通 · 淹水警報', url: 'https://bear.emic.gov.tw/MY2/topic/takeShelter/flood' },
  { name: '內政部消防署兒童版 · 緊急避難包', url: 'https://www.nfa.gov.tw/kid/index.php?article_id=1291&code=list&flag=detail&ids=659' },
]

const lessons = [
  { name: '果果', image: 'guide-guoguo.png', topic: '地震來了', icon: '🌏', source: 0,
    steps: ['趴下，降低身體重心。', '就近找堅固桌子掩護，保護頭和頸部。', '抓穩桌腳，等搖晃停止再小心行動。'],
    tip: '附近沒有桌子時，遠離玻璃和容易倒下的家具，用雙手保護頭頸。' },
  { name: '布布', image: 'guide-bubu.png', topic: '準備避難包', icon: '🎒', source: 3,
    steps: ['和大人準備飲水、食物與個人用品。', '放入手電筒、哨子等用品。', '定期和大人檢查效期，放在容易拿到的地方。'],
    tip: '避難包要選自己背得動的重量。' },
  { name: '新新', image: 'guide-xinxin.png', topic: '豪雨與淹水', icon: '🌧️', source: 2,
    steps: ['留意政府發布的淹水警戒。', '看到積水不要涉水穿越。', '跟著大人依照避難指示前往安全地點。'],
    tip: '水裡可能有破玻璃或掉落的電線，請遠離積水。' },
  { name: '小小', image: 'guide-xiaoxiao.png', topic: '火災逃生', icon: '🔥', source: 1,
    steps: ['發現火災，立刻提醒身邊的大人。', '逃生路線安全時，往下、往外逃生，不搭電梯。', '若濃煙阻路，找其他安全出口；無法逃生時關門避難並撥打 119 求救。'],
    tip: '不要為了拿東西耽誤逃生，也不要躲進浴室。' },
]

export function setupDisasterEducation(baseUrl: string) {
  const dialog = document.createElement('dialog')
  dialog.className = 'education-dialog'
  document.querySelector('#arena')!.append(dialog)
  const nav = document.createElement('nav')
  nav.className = 'education-nav'
  nav.setAttribute('aria-label', '防災學習資源')
  nav.innerHTML = '<button type="button" data-view="lessons">📚 防災教育</button><button type="button" data-view="sources">🔗 資料來源</button>'
  document.querySelector('.overlay-card')!.append(nav)

  const open = (view: 'lessons' | 'sources', selected = 0) => {
    const lesson = lessons[selected]
    dialog.innerHTML = `<div class="education-inner">
      <button type="button" class="education-close" aria-label="關閉">×</button>
      <h2 id="educationTitle">${view === 'lessons' ? '防災教育小教室' : '資料來源'}</h2>
      ${view === 'lessons' ? `
        <div class="education-tabs" role="group" aria-label="選擇防災主題">
          ${lessons.map((entry, i) => `<button type="button" data-lesson="${i}" aria-pressed="${i === selected}">${entry.icon} ${entry.topic}</button>`).join('')}
        </div>
        <article class="education-lesson">
          <img src="${baseUrl}images/${lesson.image}" alt="${lesson.name}" />
          <div><h3>${lesson.name}教你：${lesson.topic}</h3>
            <ol>${lesson.steps.map(step => `<li>${step}</li>`).join('')}</ol>
            <p class="education-tip">💡 ${lesson.tip}</p>
            <a href="${sources[lesson.source].url}" target="_blank" rel="noopener noreferrer">查看官方資料 ↗</a>
          </div>
        </article>` : `<p>角色教學參考以下官方防災資料。</p>
        <ul class="education-sources">${sources.map(source => `<li><a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.name} ↗</a></li>`).join('')}</ul>`}
      <button type="button" class="education-back">返回遊戲首頁</button>
    </div>`
    dialog.setAttribute('aria-labelledby', 'educationTitle')
    dialog.querySelector('.education-close')!.addEventListener('click', () => dialog.close())
    dialog.querySelector('.education-back')!.addEventListener('click', () => dialog.close())
    dialog.querySelectorAll<HTMLButtonElement>('[data-lesson]').forEach(button => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.lesson)
        open('lessons', index)
        dialog.querySelector<HTMLButtonElement>(`[data-lesson="${index}"]`)?.focus()
      })
    })
    if (!dialog.open) dialog.showModal()
  }
  nav.querySelectorAll<HTMLButtonElement>('button').forEach(button => {
    button.addEventListener('click', () => open(button.dataset.view === 'lessons' ? 'lessons' : 'sources'))
  })
}
