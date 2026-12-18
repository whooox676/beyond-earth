// Documents remain independently addressable. During navigation we only exchange
// their main elements, keeping the header, event listeners and decoded images.
let switching = false
const mounted = new Map()
const positions = new Map()
let transition,
  pendingFocus,
  positionKey = 0
const resolvePage = (url) =>
  url.pathname
    .split('/')
    .pop()
    .replace(/\.html$/, '') || 'index'

function mount(name) {
  const node = $('main')
  mounted.set(name, node)
  if (name === 'index') {
    initHome()
    swipe($('#hero'), change)
    swipe($('#photos'), showGallery)
  } else if (name === 'universe') universe()
  else if (name === 'solar-system') mapView()
  else startHistory()
  node.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
}

function setTab(atTop) {
  for (const link of $$('nav>[data-route]')) tabState(link, link.getAttribute('data-route') === page + '.html')
  tabState($('.drop > button'), page === 'solar-system')
  // A tab opened at the top has a known scroll position. Avoid measuring a
  // newly inserted page just to calculate a zero progress value.
  if (!atTop) return track()
  $('progress').value = 0
}

function revealPage(url, destination, restore, initial = false) {
  const scrollBefore = scrollY
  const changed = destination !== page
  const from = page
  const sceneLink = destination === 'index' && /^#scene[0-5]$/.test(url.hash)
  const sameScene = sceneLink && !changed && scrollY < innerHeight * 0.45
  transition?.cancel()
  cancelAnimationFrame(pendingFocus)
  if (dialog.open) dismiss(true)
  if (changed) {
    const before = $('main')
    before.querySelectorAll('video').forEach((video) => video.pause())
    before.querySelectorAll('iframe[src]').forEach((frame) => {
      frame.parentElement.querySelector('button').hidden = false
      frame.remove()
    })
    let next = mounted.get(destination)
    if (!next) {
      next = document.createElement('main')
      next.innerHTML = pages[destination].content
    }
    page = destination
    document.body.dataset.page = page
    document.title = pages[page].title
    before.replaceWith(next)
    if (!mounted.has(page)) {
      switching = true
      try {
        mount(page)
      } finally {
        switching = false
      }
    }
  }
  if (sceneLink && +url.hash.at(-1) !== active) scene(+url.hash.at(-1))
  if (page === 'solar-system' && url.searchParams.has('with')) {
    const requested = Number(url.searchParams.get('with'))
    if (Number.isInteger(requested) && bodies[requested]) compare(requested)
  }
  const target = url.hash && !sceneLink ? document.getElementById(url.hash.slice(1)) : null
  const atTop = restore != null ? restore === 0 : !target
  if (atTop) {
    if (scrollBefore !== 0) window.scrollTo({ top: 0, behavior: 'instant' })
  } else if (restore != null) window.scrollTo({ top: restore, behavior: 'instant' })
  else target.scrollIntoView({ behavior: 'instant' })
  setTab(atTop)
  if (initial) {
    if (!reduced) gsap.from('header', { opacity: 0, y: -10, duration: 0.4 })
    return
  }
  const incoming = target || $('main')
  if (!reduced && !sameScene) {
    const direction = Object.keys(pages).indexOf(from) > Object.keys(pages).indexOf(page) ? -1 : 1
    transition = incoming.animate(
      [
        { opacity: 0.48, transform: changed ? 'translateX(' + direction * 22 + 'px)' : 'translateY(14px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 320, easing: 'cubic-bezier(.18,.75,.22,1)' },
    )
  }
  const focused = document.activeElement
  if (!focused?.matches('header .brand, nav > [data-route]') || matchMedia('(max-width:930px)').matches) {
    // Don't force layout on the click. Let the first frame render, then move focus
    // out of the collapsed menu unless the visitor has already moved it elsewhere.
    incoming.tabIndex = -1
    pendingFocus = requestAnimationFrame(() => {
      pendingFocus = requestAnimationFrame(() => {
        if (document.activeElement === focused && incoming.isConnected && !dialog.open)
          incoming.focus({ preventScroll: true })
      })
    })
  }
}
function navigate(url) {
  const name = resolvePage(url)
  if (!Object.hasOwn(pages, name)) return
  positions.set(positionKey, scrollY)
  if (/^https?:$/.test(location.protocol) && location.pathname.split('/').length === 2 && !location.pathname.endsWith('.html')) {
    url.pathname = name === 'index' ? '/' : '/' + name
  }
  if (url.href !== location.href) {
    positionKey++
    history.pushState({ beKey: positionKey }, '', url)
  }
  revealPage(url, name)
}
history.scrollRestoration = 'manual'
positionKey = history.state?.beKey ?? 0
history.replaceState({ beKey: positionKey }, '', location.href)
mount(page)
revealPage(new URL(location.href), page, null, true)
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0) return
  const link = e.target.closest('button[data-route]')
  if (!link) return
  const url = new URL(link.dataset.route, location.href)
  if (url.origin !== location.origin || !Object.hasOwn(pages, resolvePage(url))) return
  e.preventDefault()
  navigate(url)
})
addEventListener('popstate', (e) => {
  const url = new URL(location.href),
    name = resolvePage(url)
  if (!Object.hasOwn(pages, name)) return
  positions.set(positionKey, scrollY)
  positionKey = e.state?.beKey ?? positionKey + 1
  revealPage(url, name, positions.get(positionKey))
})
// Prime just the first stills, never the film or WebGL textures.
const warmed = new Map()
function prepare(src) {
  if (warmed.has(src)) return
  const picture = new Image()
  picture.fetchPriority = 'low'
  picture.src = src
  warmed.set(src, picture)
}
function warmup() {
  if (navigator.connection?.saveData) return
  if (page !== 'exploration') prepare(img('sputnik'))
  if (page !== 'universe') prepare(img('black-still'))
  if (page !== 'index') prepare(model(0))
  prepare(img(gallery[0][0]))
  for (const i of order) prepare(model(i, true))
}
if ('requestIdleCallback' in window) requestIdleCallback(warmup, { timeout: 1600 })
else setTimeout(warmup, 450)
