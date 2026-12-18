gsap.ticker.lagSmoothing(0)
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
let page = document.body.dataset.page
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const img = (a, small = false) => 'assets/images/' + a + (small ? '-s' : '') + '.webp',
  num = (i) => String(i).padStart(2, '0'),
  mod = (i, n) => ((i % n) + n) % n
const photo = (a, label = '', small = false) => `<img loading="lazy" src="${img(a, small)}" alt="${label}">`
const logo = '<img src="assets/orbit.svg" alt="" width="44" height="40">'
const arrow = (d = 1) =>
  `<svg width="23" height="20" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" style="--dir:${d < 0 ? 180 : 0}deg" aria-hidden="true"><path d="M2 10H22M14 3l8 7-8 7"/></svg>`
const arrows = (fn) =>
  [-1, 1]
    .map(
      (d) =>
        `<button class="circle" aria-label="${d < 0 ? 'Назад' : 'Вперёд'}" onclick="${fn}(${d})">${arrow(d)}</button>`,
    )
    .join('')
let active = 0,
  frame = 0
const nav = `<button data-route="index.html">Главная</button>
 <div class="drop"><button aria-expanded="false" onclick="toggleMenu()">Планеты <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m1 1 5 5 5-5"/></svg></button>
 <div class="list"><button data-route="solar-system.html">Карта системы ${arrow()}</button>${route.map((b, i) => `<button data-route="index.html#scene${i}">${modelPic(i, true)}${b[0]} <small>${num(i + 1)}</small></button>`).join('')}</div></div>
 <button data-route="universe.html">Вселенная</button><button data-route="exploration.html">История</button><button data-route="index.html#gallery">Снимки</button>`
$('header').innerHTML =
  `<button class="brand" data-route="index.html">${logo}<span>Beyond Earth</span></button><nav aria-label="Разделы">${nav}</nav><div class="utilities"><button class="burger" aria-expanded="false" aria-label="Меню" onclick="menu()"><span></span><span></span></button></div><progress max="1" value="0" aria-label="Положение на странице"></progress>`
function toggleMenu(on = !$('.drop').classList.contains('open')) {
  $('.drop').classList.toggle('open', on)
  $('.drop > button').setAttribute('aria-expanded', on)
}
function menu(open = !$('nav').classList.contains('open')) {
  $('nav').classList.toggle('open', open)
  $('.burger').setAttribute('aria-expanded', open)
}
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.drop')) toggleMenu(false)
})
document.addEventListener('click', (e) => {
  if (!e.target.closest('.drop') || e.target.closest('[data-route]')) toggleMenu(false)
  if (!e.target.closest('.burger,.drop > button')) menu(false)
})
function tabState(link, selected) {
  link.classList.toggle('active', selected)
  if (selected) link.setAttribute('aria-current', 'page')
  else link.removeAttribute('aria-current')
}
function track() {
  if (page === 'index') {
    const middle = innerHeight * 0.45
    const hash = $('#gallery').getBoundingClientRect().top <= middle ? '#gallery' : ''
    for (const a of $$('nav>[data-route]')) {
      const match = a.getAttribute('data-route') === 'index.html' + hash
      if (a.classList.contains('active') !== match) tabState(a, match)
    }
  }
  $('progress').value = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)
}
addEventListener('scroll', track, { passive: true })
function backdrop(a) {
  return `<div class="back">${photo(a)}</div>`
}
function stats(i) {
  const b = bodies[i],
    values =
      i === 6
        ? [
            [b[3], 'Диаметр'],
            ['≈ 8 мин', 'Свет до Земли'],
            [b[5], 'Вокруг Галактики'],
          ]
        : [
            [b[3], 'Диаметр'],
            [i === 1 ? '384 400 км' : b[4], i === 1 ? 'От Земли' : 'От Солнца'],
            [b[5], i === 1 ? 'Вокруг Земли' : 'Длина года'],
          ]
  return (
    '<div class="stats">' +
    values
      .map(([value, name]) => '<div>' + value.replaceAll(' ', ' ') + '<small>' + name + '</small></div>')
      .join('') +
    '</div>'
  )
}
function info(i) {
  const b = bodies[i],
    next = i === 1 ? 2 : page === 'index' ? (i + 1) % 6 : order[(order.indexOf(i) + 1) % 9]
  return `<div class="prints">${photo(b[2], b[0])}${b[8] !== b[2] ? photo(b[8]) : ''}${page === 'solar-system' ? `<button class="open-model" onclick="lab(${i})"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="11" ry="3" transform="rotate(-25 12 12)"/></svg>Модель в 3D</button>` : ''}</div><article><div class="eyebrow">${b[9]}</div><h2>${b[0]}</h2><p>${b[6]}</p><p>${b[7]}</p>${stats(i)}<div class="row"><button data-route="solar-system.html?with=${i}#compare">Сравнить размеры</button><button onclick="detailsFor(${next})">${bodies[next][0]} ${arrow()}</button></div></article>`
}
const dialog = $('dialog')
function modal(type, html) {
  labState?.dispose()
  gsap.killTweensOf(dialog)
  dialog.scrollTop = 0
  dialog.className = type
  dialog.setAttribute(
    'aria-label',
    {
      light: 'Фотография',
      observatory: 'Интерактивная модель',
      movie: 'Кинозал',
      paper: 'Сведения об объекте',
      observed: 'Наблюдение',
      references: 'Источники',
    }[type],
  )
  dialog.innerHTML = '<button class="close circle" aria-label="Закрыть" onclick="dismiss()">×</button>' + html
  if (!dialog.open) dialog.showModal()
  else $('.close').focus({ preventScroll: true })
  document.body.classList.add('locked')
  if (!reduced) gsap.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: 0.25 })
}
function dismiss(instant = false) {
  if (!dialog.open) return
  labState?.dispose()
  gsap.killTweensOf(dialog)
  const end = () => {
    dialog.close()
    dialog.innerHTML = ''
    document.body.classList.remove('locked')
  }
  if (reduced || instant) end()
  else gsap.to(dialog, { opacity: 0, duration: 0.18, onComplete: end })
}
dialog.oncancel = (e) => {
  e.preventDefault()
  dismiss()
}
function detailsFor(i) {
  modal('paper', '<div class="info">' + info(i) + '</div>')
}
function showGallery(d) {
  frame = mod(frame + d, gallery.length)
  const stage = $('#photos')
  if (!stage.children.length)
    stage.innerHTML = gallery
      .map(
        ([a, t], i) =>
          `<button onclick="frame===${i}?light(frame):showGallery(${i}-frame)">${photo(a, t, true)}<span>${t}</span></button>`,
      )
      .join('')
  ;[...stage.children].forEach((el, i) => {
    const half = Math.floor(gallery.length / 2),
      n = mod(i - frame + half, gallery.length) - half,
      abs = Math.abs(n)
    el.style.cssText = `--n:${n};--a:${abs};z-index:${20 - abs};opacity:${abs > 2 ? 0 : 1};visibility:${abs > 3 ? 'hidden' : 'visible'}`
    el.inert = abs > 2
    if (abs === 0) el.querySelector('img').src = img(gallery[i][0])
    el.setAttribute('aria-label', (abs ? 'Выбрать снимок ' : 'Открыть снимок ') + gallery[i][1])
  })
  $('#gcount').textContent = num(frame + 1) + '　/　' + gallery.length
}
function light(i) {
  frame = mod(i, gallery.length)
  const [a, t] = gallery[frame]
  const [note, credit] = photoNotes[frame]
  modal(
    'light',
    `${zoomImage(a, t)}<div class="photo-caption"><p>${note}</p><small>${num(frame + 1)} / ${gallery.length}　·　${credit}</small></div><div class="actions">${arrows('stepLight')}</div>`,
  )
  if ($('#photos')) showGallery(0)
}
function stepLight(d) {
  light(frame + d)
}
// Держим короткие ролики в памяти, чтобы перемотка работала и без HTTP Range.
const movies = new Map()
function loadMovie(src) {
  if (location.protocol === 'file:') return Promise.resolve(src)
  if (!movies.has(src))
    movies.set(
      src,
      fetch(src)
        .then((r) => {
          if (!r.ok) throw Error(r.status)
          return r.blob()
        })
        .then((blob) => URL.createObjectURL(blob))
        .catch(() => {
          movies.delete(src)
          return src
        }),
    )
  return movies.get(src)
}
function stationVideo() {
  const src = 'assets/videos/iss.mp4'
  const stops = [
    [0, 'Станция на орбите', 'МКС облетает Землю примерно за 90 минут.'],
    [7, 'Невесомость', 'Станция и всё на борту вместе падают вокруг Земли.'],
    [14, 'Лаборатория', 'Здесь изучают, как живые клетки реагируют на невесомость.'],
    [21, 'Обед на орбите', 'Пакеты с едой приходится закреплять, чтобы они не уплыли.'],
    [28, 'Огород в космосе', 'На МКС уже вырастили салат, редис и острый перец.'],
    [35, 'Тренировка', 'Физические упражнения помогают сохранить мышцы и кости.'],
    [42, 'Вид из иллюминатора', 'За сутки экипаж может увидеть около 16 закатов.'],
  ]
  modal(
    'movie',
    `<video playsinline controls poster="${img('iss')}" aria-label="Жизнь на МКС"></video>
 <div class="caption"></div>
 <div class="film-menu"><button aria-expanded="false" class="chapter-toggle"><svg width="20" height="18" viewBox="0 0 20 18" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 3h2m3 0h13M1 9h2m3 0h13M1 15h2m3 0h13"/></svg>Главы</button>
 <div class="chapters" hidden>${stops.map(([sec, title]) => `<button data-second="${sec}"><small>00:${num(sec)}</small>${title}</button>`).join('')}</div>
 </div><small class="loading" role="status">Загрузка фильма…</small>`,
  )
  const v = $('dialog video'),
    cap = $('.caption'),
    control = $('.chapter-toggle'),
    chapters = $('.chapters'),
    hint = $('dialog .loading')
  const toggle = (show) => {
    chapters.hidden = !show
    control.setAttribute('aria-expanded', show)
  }
  let last = -2,
    seek = 0
  control.onclick = () => toggle(chapters.hidden)
  v.onclick = () => toggle(false)
  chapters.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    seek = +button.dataset.second + 0.1
    if (v.readyState) {
      v.currentTime = seek
      v.play().catch(() => {})
    }
    toggle(false)
    control.focus()
  }
  v.ontimeupdate = () => {
    const n = stops.filter(([sec]) => sec <= v.currentTime).length - 1
    if (n === last || n < 0) return
    last = n
    cap.innerHTML = `<label>На борту МКС</label><h2>${stops[n][1]}</h2><p>${stops[n][2]}</p>`
    ;[...chapters.children].forEach((el, k) => el.classList.toggle('on', n === k))
    if (!reduced)
      gsap.fromTo(cap, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.64, overwrite: true })
  }
  v.ontimeupdate()
  loadMovie(src).then((url) => {
    if (!v.isConnected) return
    v.onloadedmetadata = () => {
      if (seek) v.currentTime = seek
    }
    v.onplaying = () => {
      hint.hidden = true
    }
    v.onerror = () => {
      hint.hidden = false
      const openVideo = document.createElement("button")
      openVideo.textContent = "Открыть MP4"
      openVideo.onclick = () => window.open(src, "_blank", "noopener")
      hint.replaceChildren(openVideo)
    }
    v.src = url
    v.play().catch(() => {
      if (!v.error) hint.textContent = 'Нажмите воспроизведение'
    })
  })
}
function swipe(el, fn) {
  let point
  el.addEventListener(
    'touchstart',
    (e) => (point = e.target.closest('.options,textarea,.zoomed,input') ? null : e.touches[0]),
    { passive: true },
  )
  el.addEventListener('touchend', (e) => {
    if (!point) return
    const x = point.clientX - e.changedTouches[0].clientX
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(point.clientY - e.changedTouches[0].clientY))
      fn(Math.sign(x))
  })
}
swipe(dialog, (d) => {
  if (dialog.matches('.light')) stepLight(d)
})
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    toggleMenu(false)
    menu(false)
  }
  if (e.target.matches('textarea,video,input,select')) return
  if (dialog.open && dialog.matches('.movie')) {
    const v = dialog.querySelector('video')
    if (!v.readyState) return
    if (e.code === 'KeyM') v.muted = !v.muted
    if (e.code === 'KeyK' || (e.code === 'Space' && !e.target.closest('button:not(.close)'))) {
      e.preventDefault()
      v.paused ? v.play() : v.pause()
    }
    if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
      e.preventDefault()
      v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + (e.code === 'ArrowRight' ? 5 : -5)))
    }
    return
  }
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!d) return
  if (dialog.open) {
    if (dialog.matches('.observatory:not(:has(.static))')) $(d === 1 ? '.turn-right' : '.turn-left').click()
    if (dialog.matches('.light')) stepLight(d)
  } else if (page === 'index') {
    const r = $('#gallery').getBoundingClientRect()
    if (r.top < innerHeight / 2 && r.bottom > innerHeight / 2) showGallery(d)
    else if (scrollY < innerHeight * 0.6) change(d)
    else if (
      $('#journal').getBoundingClientRect().top < innerHeight * 0.5 &&
      $('#journal').getBoundingClientRect().bottom > innerHeight * 0.5
    )
      leaf(d)
  } else if (page === 'exploration' && scrollY < innerHeight * 0.6) stepEra(d)
})
const observer = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('visible')
        observer.unobserve(e.target)
      }
    }),
  { threshold: 0.12 },
)
function zoomImage(id, title) {
  return `<button class="zoom" aria-pressed="false" aria-label="Изменить масштаб" onclick="toggleZoom(this,event)"><img src="${img(id)}" alt="${title}" draggable="false"></button>`
}
function setZoom(el, on, x, y) {
  el.style.setProperty('--x', x + '%')
  el.style.setProperty('--y', y + '%')
  el.classList.toggle('zoomed', on)
  el.setAttribute('aria-pressed', on)
  if ($('#locate')) $('#locate').textContent = on ? 'Весь снимок' : 'Показать крупно'
}
function toggleZoom(el, event) {
  const rect = el.getBoundingClientRect()
  setZoom(
    el,
    !el.classList.contains('zoomed'),
    event.detail ? (100 * (event.clientX - rect.x)) / rect.width : 50,
    event.detail ? (100 * (event.clientY - rect.y)) / rect.height : 50,
  )
}
dialog.addEventListener('pointermove', (e) => {
  const el = e.target.closest('.zoomed')
  if (!el || e.pointerType !== 'mouse') return
  const r = el.getBoundingClientRect()
  el.style.setProperty('--x', (100 * (e.clientX - r.left)) / r.width + '%')
  el.style.setProperty('--y', (100 * (e.clientY - r.top)) / r.height + '%')
})
function references() {
  const refs = [
    ['Планеты и их размеры', 'NASA · Солнечная система', 'https://science.nasa.gov/solar-system/'],
    [
      'Станция на орбите',
      'NASA · Факты о МКС',
      'https://www.nasa.gov/international-space-station/space-station-facts-and-figures/',
    ],
    ['Экспедиции к Луне', 'NASA · «Артемида-2»', 'https://www.nasa.gov/mission/artemis-ii/'],
    [
      'Вертолёт на Марсе',
      'NASA · «Индженьюити»',
      'https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/',
    ],
    [
      'Масса колец Сатурна',
      'NASA · «Кассини»',
      'https://science.nasa.gov/missions/cassini/nasas-cassini-data-show-saturns-rings-relatively-new/',
    ],
    [
      'Изображение тени M87*',
      'Event Horizon Telescope',
      'https://eventhorizontelescope.org/press-release-april-10-2019-astronomers-capture-first-image-black-hole',
    ],
    ['Визуализация чёрной дыры', 'NASA Goddard', 'https://svs.gsfc.nasa.gov/13326/'],
  ]
  modal(
    'references',
    `<div class="reading"><div class="eyebrow">Beyond Earth</div><h2>Источники</h2>
 <p>Планеты на главной странице — трёхмерные модели. Освещение, орбиты и маркеры миссий показаны условно. Для моделей использованы карты Solar System Scope и снимки ночной Земли NASA Black Marble.</p>
 ${refs.map(([subject, author, url]) => `<a href="${url}" rel="noopener" target="_blank"><strong>${subject}</strong><span>${author}</span>${arrow()}</a>`).join('')}
</div>`,
  )
}
