let labState = null
const model = (i, small = false) => 'assets/atlas/' + i + (small ? 'mini' : '') + '.webp'
const modelPic = (i, small = false) => `<img draggable="false" alt="" src="${model(i, small)}">`
function change(d) {
  scene(active + d)
}
function scene(i) {
  const previous = active
  active = mod(i, 6)
  const b = bodies[active],
    box = $('#hero'),
    item = journey[active]
  const prev = $('.hero-copy:not(.old)'),
    bg = $('.hero-photo:not(.old)')
  if (prev && active === previous) return
  const dir = mod(active - previous, 6) > 3 ? -1 : 1
  box.style.setProperty('--accent', b[10])
  box.dataset.world = active
  record(active, dir)
  const next = document.createElement('div')
  next.className = 'hero-photo'
  next.dataset.id = active
  next.innerHTML = `<div class="orbspin">${modelPic(active)}</div>`
  $('.globes').append(next)
  const copy = document.createElement('div')
  copy.className = 'hero-copy'
  copy.innerHTML = `<div class="eyebrow">Путешествие за пределы Земли</div><h1 aria-label="${b[0]}">${b[0]
    .split('')
    .map((l) => '<span>' + l + '</span>')
    .join('')}</h1>
 <p>${item.lead}</p><div class="actions"><button class="pill" onclick="lab(active)">Исследовать ${arrow()}</button></div>`
  box.insertBefore(copy, $('.deck'))
  const beacon = $('.beacon')
  beacon.querySelector('span').textContent = item.mark
  beacon.setAttribute('aria-label', item.spot)
  beacon.title = 'Бортовой журнал · ' + item.spot
  $('.globes').title = 'Рассмотреть в 3D · ' + b[0]
  if (prev) {
    prev.style.setProperty('--old-top', prev.offsetTop + 'px')
    prev.classList.add('old')
    prev.inert = true
    bg.classList.add('old')
    if (!reduced) {
      gsap.to(prev, { opacity: 0, y: -16 * dir, duration: 0.29, onComplete: () => prev.remove() })
      gsap.to(bg, {
        opacity: 0,
        xPercent: -8 * dir,
        scale: 0.82,
        duration: 0.82,
        ease: 'power2.inOut',
        onComplete: () => bg.remove(),
      })
    } else {
      prev.remove()
      bg.remove()
    }
  }
  if (!reduced && (prev || !switching)) {
    gsap.from(next, {
      opacity: 0,
      xPercent: prev ? 18 * dir : 4,
      rotation: prev ? 7 * dir : 0,
      scale: prev ? 0.84 : 1.04,
      duration: 1.25,
      delay: prev ? 0.13 : 0,
      ease: 'power3.out',
    })
    gsap.from(copy.querySelectorAll('h1 span'), {
      opacity: 0,
      yPercent: prev ? 42 * dir : 25,
      stagger: 0.046,
      duration: 0.91,
      delay: prev ? 0.18 : 0,
      ease: 'power4.out',
    })
    gsap.from(copy.querySelectorAll('.eyebrow,p,.actions'), {
      opacity: 0,
      y: 14,
      stagger: 0.095,
      duration: 0.74,
      delay: 0.18,
      ease: 'power3.out',
    })
    gsap.fromTo(
      beacon,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.6, delay: 0.52, overwrite: true },
    )
  }
  $$('.thumbs button').forEach((el, k) => {
    el.classList.toggle('selected', k === active)
    el.setAttribute('aria-pressed', k === active)
  })
}
function initHome() {
  $('.thumbs').innerHTML = route
    .map((b, i) => `<button onclick="scene(${i})"><span>${modelPic(i, true)}</span>${b[0]}</button>`)
    .join('')
  $('#gallery .actions button').innerHTML = $('.pages button').innerHTML = arrow(-1)
  $('#gallery .actions button:last-of-type').innerHTML = $('.pages button:last-of-type').innerHTML = arrow()
  $('.photo-tools button').insertAdjacentHTML('beforeend', arrow())
  $('.orrery').innerHTML = [6, 7, 8, 0, 2, 3]
    .map(
      (id, i) =>
        `<div style="--j:${i};--theta:${[0, 14, -53, 160, 20, 137][i]}deg">${modelPic(id, true)}</div>`,
    )
    .join('')
  swipe($('#journal'), leaf)
  scene(/^#scene[0-5]$/.test(location.hash) ? +location.hash.at(-1) : 0)
  showGallery(0)
  if (!reduced) {
    const globes = $('.globes')
    // Shift only the artwork so the controls stay under the pointer.
    const orbit = $('.field'),
      stars = $('#hero .stars')
    let scheduled = false
    function parallax() {
      scheduled = false
      const t = Math.min(1, scrollY / innerHeight)
      orbit.style.transform = 'translateY(' + t * 8 + 'vh) scale(' + (1 + t * 0.055) + ')'
      stars.style.transform = 'translateY(' + t * 16 + 'vh)'
    }
    addEventListener(
      'scroll',
      () => {
        if (page === 'index' && !scheduled && scrollY < innerHeight * 1.25) {
          scheduled = true
          requestAnimationFrame(parallax)
        }
      },
      { passive: true },
    )
    $('#hero').onpointermove = (e) => {
      if (e.pointerType === 'mouse')
        gsap.to(globes, {
          x: (e.clientX / innerWidth - 0.5) * 16,
          y: (e.clientY / innerHeight - 0.5) * 12,
          duration: 1.45,
          overwrite: 'auto',
        })
    }
    if (!switching)
      gsap.fromTo(
        '.thumbs button',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, stagger: 0.047, duration: 0.75, delay: 0.14, ease: 'power3.out' },
      )
  }
}
let entry = -1
function record(i, direction = 1) {
  if (entry === i) return
  entry = i
  const story = journey[i],
    person = bodies[i],
    stage = $('.record-photo')
  const prev = stage.lastElementChild
  const shot = document.createElement('button')
  shot.setAttribute('aria-label', 'Увеличить снимок · ' + gallery[story.image][1])
  shot.onclick = () => light(story.image)
  shot.innerHTML = `${photo(gallery[story.image][0])}<small>${story.by}</small><b aria-hidden="true">+</b>`
  stage.append(shot)
  $('.entry').innerHTML = `<h2>${story.title}</h2><p>${story.text}</p>
 <div class="sources"><button class="text-btn" onclick="detailsFor(${i})">${person[0]} в цифрах ${arrow()}</button>
 </div>`
  $('.pages span').textContent = num(i + 1) + '　/　06'
  if (prev) {
    prev.inert = true
    if (!reduced) {
      gsap.fromTo(
        shot,
        { clipPath: 'inset(0 ' + (direction > 0 ? '0 0 100%' : '100% 0 0') + ')' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.84,
          ease: 'power3.inOut',
          onComplete: () => prev.remove(),
        },
      )
      gsap.from(shot.querySelector('img'), { scale: 1.14, duration: 1.28, ease: 'power2.out' })
      gsap.from('.entry>*', {
        opacity: 0,
        x: direction * 20,
        stagger: 0.07,
        duration: 0.72,
        ease: 'power3.out',
      })
    } else prev.remove()
  }
}
function leaf(d) {
  const i = mod(entry + d, route.length)
  record(i, d)
  scene(i)
}
function visit(i) {
  record(i)
  navigate(new URL('#journal', location.href))
}
