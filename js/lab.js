// One WebGL context, created only after the visitor enters the observatory.
let surfaceCanvas, renderer
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
function lab(i) {
  const b = bodies[i],
    [question, task] = labNotes[i]
  const source = $('.globes')?.getBoundingClientRect()
  const [, lat, , sx, sy, sz] = Globe.view[i]
  const initialLight = Math.round(50 + (50 * sz) / Math.hypot(sx, sy, sz))
  const state = { pending: true, yaw: 0, tilt: 0, light: initialLight }
  modal(
    'observatory',
    `<div class="stars"></div>
 <div class="instrument">
  <div class="specimen">
   <div class="render-space">
    <div class="model-target" data-id="${i}">${modelPic(i)}</div>
   </div>
   <div class="spin-tools">
    <button class="circle turn-left" aria-label="Повернуть влево">${arrow(-1)}</button>
    <button class="reset">Сбросить вид</button>
    <button class="circle turn-right" aria-label="Повернуть вправо">${arrow()}</button>
   </div>
   <small class="spin-info" role="status">Загружаем поверхность…</small>
  </div>
  <article>
   <div class="eyebrow">Интерактивная модель</div>
   <h2>${b[0]}</h2>${stats(i)}
   <h3>${question}</h3>
   <p class="task">${task}</p>
   <div class="illumination">
    <label for="phase">Ночь</label><input id="phase" type="range" min="1" max="99" value="${initialLight}" aria-label="Освещённая часть диска, %"><label for="phase">День</label>
   </div>
   <button class="pill" onclick="${page === 'index' ? 'visit' : 'detailsFor'}(${i})">${page === 'index' ? 'Бортовой журнал' : 'К описанию'} ${arrow()}</button>
  </article>
 </div>`
  )
  labState = state
  const display = $('.model-target'),
    range = $('#phase'),
    stage = $('.render-space')
  if (i === 6) $('.illumination').remove()
  else if (matchMedia('(max-width:950px)').matches) $('.specimen').append($('.illumination'))
  if (!reduced && source && source.bottom > 0 && innerWidth > 700) {
    const to = stage.getBoundingClientRect()
    gsap.from(stage, {
      x: source.left + source.width / 2 - to.left - to.width / 2,
      y: source.top + source.height / 2 - to.top - to.height / 2,
      scale: source.width / to.width,
      duration: 0.85,
      ease: 'power3.inOut',
    })
    gsap.from('.instrument article,.spin-tools', {
      opacity: 0,
      y: 18,
      delay: 0.33,
      duration: 0.54,
      stagger: 0.07,
    })
  }
  const current = () => labState === state && display.isConnected
  let request = 0,
    timer,
    drag = null,
    spin
  function paint(quick = false) {
    if (!current() || state.pending) return
    const side = Math.round(clamp(stage.clientWidth * devicePixelRatio * 1.24, 520, quick ? 600 : 1180))
    if (surfaceCanvas.width !== side) surfaceCanvas.width = surfaceCanvas.height = side
    const z = state.light / 50 - 1,
      k = Math.sqrt(1 - z * z) / Math.hypot(sx, sy)
    renderer.draw(state.yaw, state.tilt, [k * sx, k * sy, z])
  }
  function schedule() {
    clearTimeout(timer)
    if (!request)
      request = requestAnimationFrame(() => {
        request = 0
        paint(true)
      })
    timer = setTimeout(() => paint(), 165)
  }
  function adjust(target) {
    if (spin) spin.kill()
    if (reduced) {
      Object.assign(state, target)
      schedule()
    } else
      spin = gsap.to(state, {
        ...target,
        duration: 0.72,
        ease: 'power3.out',
        onUpdate: () => {
          if (current()) {
            range.value = state.light
            schedule()
          }
        },
      })
  }
  range.oninput = () => {
    spin?.kill()
    state.light = +range.value
    schedule()
  }
  $('.reset').onclick = () => {
    range.value = initialLight
    adjust({ yaw: 0, tilt: 0, light: initialLight })
  }
  $('.turn-left').onclick = () => adjust({ yaw: state.yaw + 30 })
  $('.turn-right').onclick = () => adjust({ yaw: state.yaw - 30 })
  stage.onpointerdown = (e) => {
    if (e.button !== 0 || drag || state.pending) return
    spin?.kill()
    stage.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: state.yaw, tilt: state.tilt }
  }
  stage.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    state.yaw = drag.yaw - (148 * (e.clientX - drag.x)) / stage.clientWidth
    state.tilt = clamp(
      drag.tilt + (90 * (e.clientY - drag.y)) / stage.clientWidth,
      i === 4 ? -17 : -80 - lat,
      80 - lat
    )
    schedule()
  }
  stage.onlostpointercapture = () => {
    drag = null
  }
  state.dispose = () => {
    clearTimeout(timer)
    cancelAnimationFrame(request)
    spin?.kill()
    labState = null
  }
  async function mount() {
    try {
      if (!renderer) {
        surfaceCanvas = document.createElement('canvas')
        renderer = Globe.create(surfaceCanvas)
        surfaceCanvas.addEventListener('webglcontextlost', () => {
          renderer = null
          labState?.fallback()
        })
      }
      if (!(await renderer.load(i)) || !current()) return
      state.pending = false
      paint()
      display.append(surfaceCanvas)
      display.classList.add('loaded')
      $('.spin-info').textContent = 'Потяните за модель, чтобы повернуть её'
    } catch {
      if (current()) state.fallback()
    }
  }
  state.fallback = () => {
    if (!current()) return
    state.pending = true
    display.classList.remove('loaded')
    surfaceCanvas?.remove()
    $('.instrument').classList.add('static')
    $('.instrument .eyebrow').textContent = 'Модель объекта'
    $('.spin-info').textContent = 'Статичная модель · 3D недоступно в этом браузере'
    $('.instrument h3').textContent = b[9]
    $('.instrument .task').textContent = b[7]
  }
  mount()
}
