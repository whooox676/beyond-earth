function universe() {
  $('#sky').innerHTML = sky
    .map(
      ({ title, hero, source, text, button }, i) => `<section class="cosmos dark" id="sky${i}">
 <div class="exposure">${photo(hero)}${i === 0 ? '<video muted loop playsinline preload="none" poster="' + img(hero) + '" src="assets/videos/hole.mp4"></video>' : ''}</div>
 <div class="copy reveal ${i === 0 && switching ? 'visible' : ''}"><div class="eyebrow">Тайны Вселенной　/　${num(i + 1)}</div>
 <${i ? 'h2' : 'h1'}>${title}</${i ? 'h2' : 'h1'}><p>${text}</p>
 <button class="focus-link" onclick="observePhoto(${i})">${photo(sky[i].detail, '', true)}${button} ${arrow()}</button></div>
 <div class="origin">${i === 0 ? '<button class="pause" aria-label="Воспроизвести визуализацию"><span class="play"></span></button>' : ''}<small>${source}</small></div>
 <button class="next" data-route="${i === 3 ? 'exploration.html' : '#sky' + (i + 1)}">${sky[i + 1]?.title.replace(/<\/?i>/g, '') || 'Освоение космоса'} ${arrow()}</button>
 </section>`,
    )
    .join('')
  const video = $('#sky0 video'),
    pause = $('.pause')
  let running = !reduced,
    onScreen = false
  function update() {
    if (running && onScreen && video.isConnected && !document.hidden)
      video.play().catch(() => {
        pause.setAttribute('aria-label', 'Воспроизвести визуализацию')
      })
    else video.pause()
  }
  video.onplay = video.onpause = () => {
    pause.setAttribute(
      'aria-label',
      video.paused ? 'Воспроизвести визуализацию' : 'Приостановить визуализацию',
    )
    pause.innerHTML = video.paused ? '<span class="play"></span>' : '<b></b>'
  }
  pause.onclick = () => {
    running = video.paused
    update()
  }
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting
    update()
  }).observe($('#sky0'))
  document.addEventListener('visibilitychange', update)
}
function observePhoto(i) {
  const item = sky[i]
  modal(
    'observed',
    `<div class="look"><div class="scope">${zoomImage(item.detail, item.caption)}<small>Нажмите на снимок, чтобы изменить масштаб</small></div>
 <article><div class="eyebrow">${item.credit}</div><h2>${item.caption}</h2><p>${item.note}</p>
 <button class="pill" onclick="dismiss()">К наблюдениям ${arrow()}</button></article></div>`,
  )
}
let yearIndex = -1
function era(i) {
  i = mod(i, historyData.length)
  if (yearIndex === i) return
  yearIndex = i
  const [year, title, a, desc, day, caption] = historyData[i]
  const el = $('#event'),
    prev = el.lastElementChild,
    current = document.createElement('div')
  current.className = 'moment'
  current.innerHTML = `<div class="event-photo">${photo(a, title)}<small>${caption}</small></div>
 <div class="event-text"><div class="eyebrow">${day} ${year}</div><h2>${title}</h2><p>${desc}</p><div class="actions">${arrows('stepEra')}</div></div>`
  el.append(current)
  if (prev) prev.inert = true
  $$('#timeline button').forEach((b, k) => {
    b.classList.toggle('current', k === i)
    b.setAttribute('aria-pressed', i === k)
  })
  if (!reduced && (prev || !switching)) {
    if (prev) gsap.to(prev, { opacity: 0, duration: 0.48, onComplete: () => prev.remove() })
    gsap.from(current.querySelector('.event-photo'), {
      opacity: 0,
      clipPath: 'inset(0 90% 0 0)',
      duration: 0.94,
      ease: 'power3.inOut',
    })
    gsap.from(current.querySelectorAll('.event-text>*'), {
      opacity: 0,
      y: 24,
      duration: 0.67,
      delay: prev ? 0.2 : 0.02,
      stagger: 0.07,
      ease: 'power3.out',
    })
  } else prev?.remove()
}
function stepEra(d) {
  era(yearIndex + d)
}
function startHistory() {
  $('#timeline').innerHTML = historyData
    .map(([year], k) => `<button onclick="era(${k})">${year}</button>`)
    .join('')
  era(0)
  swipe($('#story'), stepEra)
}
function findHelicopter() {
  const galleryShot = gallery.find(([item]) => item === 'rover')
  modal(
    'observed',
    `<div class="look"><div class="scope">${zoomImage(galleryShot[0], galleryShot[1])}<small>Снимок от 6 апреля 2021 года · NASA / JPL-Caltech</small></div>
 <article><div class="eyebrow">Кратер Езеро</div><h2>Где вертолёт?</h2>
 <p>Посмотрите левее марсохода. Почти в центре снимка видны две лопасти и тонкие посадочные опоры. Отсюда «Индженьюити» отправится в первый полёт через 13 дней.</p>
 <button class="pill" onclick="locate()" id="locate">Показать крупно</button></article></div>`,
  )
}
function locate() {
  const z = $('.zoom')
  setZoom(z, !z.classList.contains('zoomed'), 48, 37.5)
}
// Карта показывает порядок орбит. Размеры тел на отдельной шкале пропорциональны диаметрам.
function mapView() {
  const radii = [0, 95, 142, 186, 228, 270, 314, 358, 403],
    angles = [0, 24, 124, 224, 320, 44, 163, 247, 349]
  const sizes = [94, 32, 49, 53, 43, 86, 134, 59, 58]
  const coords = angles.map((a, k) => [
    440 + radii[k] * Math.cos((a * Math.PI) / 180),
    334 + radii[k] * 0.71 * Math.sin((a * Math.PI) / 180),
  ])
  const attributes = (i) =>
    `onmouseenter="highlight(${i})" onfocus="highlight(${i})" onclick="detailsFor(${i})"`
  $('#objects').innerHTML = order
    .map(
      (i, k) =>
        `<button ${attributes(i)}><small>${num(k)}</small>${bodies[i][0]}<span>${i === 6 ? 'Звезда' : bodies[i][4]}</span>${arrow()}</button>`,
    )
    .join('')
  $('#plot').innerHTML =
    '<svg viewBox="0 0 880 668" fill="none" stroke="#adc2df55" aria-hidden="true">' +
    radii
      .slice(1)
      .map((r) => `<ellipse cx="440" cy="334" rx="${r}" ry="${r * 0.71}"/>`)
      .join('') +
    '</svg>' +
    coords
      .map(
        ([x, y], k) =>
          `<button style="left:${x / 8.8}%;top:${y / 6.68}%;--size:${sizes[k] / 8.8}%;--delay:-${k * 1.6}s" ${attributes(order[k])}>${modelPic(order[k], true)}<span>${bodies[order[k]][0]}</span></button>`,
      )
      .join('')
  highlight(0)
  const options = [6, 7, 8, 1, 2, 3, 4, 9, 5],
    start = Number(new URLSearchParams(location.search).get('with') ?? 3)
  $('#partner').innerHTML = options.map((i) => `<option value="${i}">${bodies[i][0]}</option>`).join('')
  $('#partner').onchange = (e) => compare(+e.target.value)
  compare(options.includes(start) ? start : 3)
  if (!reduced && !switching) {
    gsap.from('#objects button', { opacity: 0, x: -18, stagger: 0.042, duration: 0.72 })
    gsap.from('#plot', { opacity: 0, scale: 0.92, rotation: -4, duration: 1.35, ease: 'power3.out' })
  }
}
function highlight(i) {
  for (const id of ['#objects', '#plot'])
    $$(id + ' button').forEach((el, j) => el.classList.toggle('on', order[j] === i))
  $$('#plot ellipse').forEach((el, j) => el.classList.toggle('on', order[j + 1] === i))
}
function compare(i) {
  if (!i) i = 3
  $('#partner').value = i
  const ratio = diameters[i] / diameters[0]
  const decimal = (n) => n.toLocaleString('ru-RU', { maximumFractionDigits: n < 1 ? 2 : 1 })
  const names = [
    'Земли',
    'Луны',
    'Марса',
    'Юпитера',
    'Сатурна',
    'Нептуна',
    'Солнца',
    'Меркурия',
    'Венеры',
    'Урана',
  ]
  const times = decimal(Math.max(ratio, 1 / ratio))
  const relation =
    Math.abs(1 - ratio) < 0.1
      ? 'на ' + decimal((1 - ratio) * 100) + ' %'
      : 'в ' + times + (times.includes(',') || ['2', '3', '4'].includes(times) ? ' раза' : ' раз')
  $('#ratio').innerHTML =
    `Диаметр ${names[i]} ${relation} ${ratio >= 1 ? 'больше' : 'меньше'} земного. Если уменьшить Землю до 2 см в поперечнике, диаметр ${names[i]} составит <strong>${decimal(ratio * 2)} см</strong>.${i === 3 ? ' Почти как у футбольного мяча.' : ''}`
  const scales = [1 / Math.max(1, ratio), Math.min(1, ratio)]
  $$('.worlds div').forEach((el, k) => {
    const id = k ? i : 0
    el.style.setProperty('--diameter', scales[k])
    el.innerHTML = modelPic(id)
    el.dataset.world = id
  })
  $('.sizes').innerHTML =
    [0, i].map((k) => `<div>${bodies[k][0]}<small>Ø ${bodies[k][3]}</small></div>`).join('') +
    (i === 4 ? '<small>Диаметр Сатурна указан без колец</small>' : '')
  $('#more-about').innerHTML = 'Подробнее ' + arrow()
  $('#more-about').onclick = () => detailsFor(i)
  if (!reduced)
    gsap.fromTo('.worlds img,#ratio', { opacity: 0.15 }, { opacity: 1, duration: 0.62, overwrite: true })
}
function playYoutube(button) {
  const player = button.nextElementSibling.content.querySelector('iframe').cloneNode()
  player.src = player.dataset.src + '?autoplay=1'
  button.parentElement.append(player)
  button.hidden = true
  player.focus()
}
