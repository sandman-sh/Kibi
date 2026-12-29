import React, { useId, useEffect, useRef, useState } from 'react'
export const pets = [
  {
    name: 'Miso',
    species: 'Ginger cat',
    tone: 'Playful and curious. Use a little humor and ask thoughtful questions.',
    label: 'Curious',
    color: '#f8dfb5',
    voice: 'ritu',
  },
  {
    name: 'Pip',
    species: 'Little penguin',
    tone: 'Concise, energetic and practical. Break difficult work into steps.',
    label: 'Focused',
    color: '#d2e6fc',
    voice: 'simran',
  },
  {
    name: 'Bun',
    species: 'Cloud bunny',
    tone: 'Gentle and patient. Encourage progress, explain with examples.',
    label: 'Gentle',
    color: '#f9dae3',
    voice: 'priya',
  },
]
export function Pet({ index = 0, mood = 'idle', level = 0, mini = false }) {
  const id = useId().replaceAll(':', '')
  const ref = useRef()
  const cat = index === 0,
    bird = index === 1,
    rabbit = index === 2
  const ink = bird ? '#192d43' : rabbit ? '#67453e' : '#5a3424'
  const cream = bird ? '#fffdf4' : '#fff7e8'
  const fur = cat ? '#f3a34b' : bird ? '#364e68' : '#fffaf3'
  const color = 'url(#' + id + 'fur)'
  const asleep = mood === 'sleep'
  const happy = [
    'happy',
    'wave',
    'jump',
    'dance',
    'spin',
    'groove',
    'treat',
    'drum',
    'stretch',
  ].includes(mood)
  useEffect(() => {
    if (mini) return
    const track = (e) => {
      const box = ref.current?.getBoundingClientRect()
      if (!box) return
      const dx = (e.clientX - box.left - box.width / 2) / box.width
      const dy = (e.clientY - box.top - box.height / 2) / box.height
      ref.current.style.setProperty('--dx', Math.max(-4, Math.min(dx * 6, 4)) + 'px')
      ref.current.style.setProperty('--dy', Math.max(-2, Math.min(dy * 4, 2)) + 'px')
    }
    window.addEventListener('pointermove', track)
    return () => window.removeEventListener('pointermove', track)
  }, [mini])
  return (
    <svg
      ref={ref}
      className={'pet species' + index + ' ' + mood + (mini ? ' miniPet' : '')}
      viewBox={mini ? '25 12 190 181' : '0 0 240 240'}
      aria-label={pets[index].name}
      role="img"
      stroke={ink}
      strokeWidth="4.2"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill={color}
    >
      <defs>
        <linearGradient id={id + 'fur'} x1="0" y1="0" x2=".32" y2="1">
          <stop stopColor={cat ? '#ffc470' : bird ? '#567797' : '#fffefa'} />
          <stop offset=".74" stopColor={fur} />
          <stop offset="1" stopColor={cat ? '#e48939' : bird ? '#293f58' : '#efd7c7'} />
        </linearGradient>
        <clipPath id={id + 'mask'}>
          <path d="M40 116 Q40 56 120 56 Q200 56 200 116 Q210 174 120 174 Q30 174 40 116" />
        </clipPath>
      </defs>
      {!mini && (
        <ellipse
          className="ground"
          cx="120"
          cy="218"
          rx="76"
          ry="10"
          fill="#3e472b"
          opacity=".2"
          stroke="none"
        />
      )}
      <g className="creature">
        {cat && (
          <g className="tail">
            <path d="M152 197Q211 218 217 160" strokeWidth="27" fill="none" />
            <path d="M152 197Q211 218 217 160" stroke={fur} strokeWidth="19" fill="none" />
            <path d="M214 176l-13-4m5 20-10-8" stroke="#c5672d" strokeWidth="6" />
            <path d="M217 160l-1 5" stroke={cream} strokeWidth="18" />
          </g>
        )}
        {rabbit && <circle cx="174" cy="185" r="21" fill="white" />}
        <g className="body">
          <path d="M68 146Q53 165 61 198Q66 218 121 216Q185 221 182 191Q184 161 168 140Z" />
          <ellipse cx="120" cy="182" rx="41" ry="32" stroke="none" fill={cream} />
          {[-1, 1].map((side) => (
            <g key={side} transform={side < 0 ? 'translate(240 0) scale(-1 1)' : ''}>
              <g className="foot">
                <path
                  fill={bird ? '#ffae42' : cream}
                  d="M134 213 Q128 199 151 198 Q174 196 177 209 Q180 221 154 220 Q137 221 134 213Z"
                />
                {!bird && <path d="M162 218l-1-5m-8 6-1-5" strokeWidth="2.5" stroke="#d5a68a" />}
              </g>
              <g className={side > 0 ? 'arm rightArm' : 'arm leftArm'}>
                {bird ? (
                  <path d="M170 142Q211 152 199 191Q190 204 172 173" />
                ) : (
                  <>
                    <path d="M170 149Q191 174 159 191Q144 197 139 180L146 160" />
                    <path
                      d="M160 173Q168 177 163 185Q143 201 140 180Q144 171 160 173"
                      fill={cream}
                      stroke="none"
                    />
                  </>
                )}
              </g>
            </g>
          ))}
          <path
            fill={cat ? '#357b64' : bird ? '#e98748' : '#d75b76'}
            d="M70 148Q120 160 169 148L164 163Q119 178 74 162Z"
          />
          <circle cx="120" cy="173" r="9" fill="#ffca55" strokeWidth="3" />
          <path d="M119 178v-5" strokeWidth="3" />
        </g>
        {mood === 'drum' && (
          <g className="drumProp" strokeWidth="3">
            <path d="M78 179L82 207Q120 223 158 207L162 179" fill="#e77846" />
            <path d="M84 187l10 20 15-17 13 19 12-19 12 15 10-18" stroke="#ffc56c" fill="none" />
            <ellipse cx="120" cy="179" rx="42" ry="12" fill="#fff5cf" />
          </g>
        )}
        {mood === 'treat' && (
          <g className="treatProp" strokeWidth="3">
            <circle cx="120" cy="179" r="25" fill="#eda95d" />
            <path d="M111 166l3 2m17 10 2 2m-19 10 3-2" strokeWidth="7" fill="none" />
          </g>
        )}
        <g className="head">
          {rabbit &&
            [-1, 1].map((d) => (
              <g key={d} transform={d === 1 ? '' : 'translate(240 0) scale(-1 1)'}>
                <g className="longEar">
                  <path d="M128 78Q128 4 163 10Q193 20 163 89Z" />
                  <path d="M142 73Q146 25 161 24Q176 29 152 80" fill="#ffaeb7" stroke="none" />
                </g>
              </g>
            ))}
          {cat ? (
            <>
              <path d="M42 104Q35 76 46 45Q51 31 63 37L94 56Q120 49 146 56L177 37Q191 31 196 49Q204 81 198 104Q214 147 170 160Q122 174 70 161Q26 150 42 104Z" />
              <path
                fill="#ee8674"
                strokeWidth="2.8"
                d="M54 83Q50 61 57 49L77 64M163 64L183 49Q190 66 186 83"
              />
            </>
          ) : (
            <path d="M41 115Q39 49 120 49Q201 49 199 118Q206 166 120 166Q33 166 41 115Z" />
          )}
          {cat && (
            <>
              <path
                d="M49 130Q63 116 90 121Q104 123 112 107Q121 94 130 109Q138 125 160 121Q180 113 193 133Q187 160 120 163Q57 161 49 130"
                fill={cream}
                stroke="none"
              />
              <path
                d="M109 58l2 12m10-13v20m13-18-2 12M44 108l11 3m-12 7 10 1m144-11-11 3m10 7-10 1"
                stroke="#c97633"
                strokeWidth="6"
              />
              <path d="M58 131l-27-5m28 13-24 4m147-12 27-5m-28 13 24 4" strokeWidth="2.8" />
            </>
          )}
          {bird && (
            <>
              <path
                d="M53 121Q54 73 92 74Q111 75 120 92Q130 74 151 74Q188 74 188 122Q189 160 120 162Q52 160 53 121Z"
                fill={cream}
                stroke="none"
              />
              <path d="M109 51Q93 26 111 28L125 40Q140 23 150 34L133 51" />
            </>
          )}
          {rabbit && (
            <g transform="translate(162 64) rotate(16)">
              <path
                d="M0 0Q-32-30-27 4Q-28 24 0 8Q30 27 27 0Q32-25 0 0Z"
                fill="#ef7990"
                strokeWidth="3"
              />
              <circle cy="4" r="7" fill="#ffc0c9" strokeWidth="3" />
            </g>
          )}
          <g className="face">
            {[81, 159].map((x, n) => (
              <g key={x}>
                <ellipse
                  cx={x + (n ? 9 : -9)}
                  cy="128"
                  rx="12"
                  ry="6"
                  fill={bird ? '#f6ae94' : '#f59a8b'}
                  stroke="none"
                  opacity=".86"
                />
                {asleep || happy ? (
                  <path
                    d={asleep ? 'M' + (x - 10) + ' 113q10 9 20 0' : 'M' + (x - 10) + ' 116q10-15 20 0'}
                    fill="none"
                    strokeWidth="5"
                  />
                ) : (
                  <g className="eye">
                    <ellipse cx={x} cy="109" rx="9.5" ry="12" stroke="none" fill="#322624" />
                    <circle cx={x - 3} cy="104" r="3.6" fill="white" stroke="none" />
                    <circle cx={x + 4} cy="114" r="1.7" fill="#ffeacf" stroke="none" />
                  </g>
                )}
              </g>
            ))}
            {(mood === 'talk' || happy) && (
              <ellipse
                fill="#f0847d"
                cx="120"
                cy="132"
                rx="8"
                ry={happy ? 8 : 2 + 10 * level}
                strokeWidth="3"
              />
            )}
            {bird ? (
              <path
                fill="#ffb448"
                d="M104 119Q118 100 136 119Q128 131 120 130Q111 130 104 119Z"
                strokeWidth="3"
              />
            ) : (
              <>
                <path
                  fill="#62362c"
                  strokeWidth="2"
                  d="M114 117Q113 112 120 113Q127 112 126 117L120 122Z"
                />
                <path
                  d="M120 121Q116 134 106 126M120 121Q124 134 134 126"
                  fill="none"
                  strokeWidth="3.1"
                />
              </>
            )}
            {mood === 'study' && (
              <g stroke="#314735" fill="#ffffff17" strokeWidth="4">
                <rect x="57" y="92" width="48" height="36" rx="16" />
                <rect x="135" y="92" width="48" height="36" rx="16" />
                <path d="M105 104h30" />
              </g>
            )}
          </g>
          {mood === 'groove' && (
            <g stroke="#24384a">
              <path d="M36 115C23 8 215 8 204 115" strokeWidth="10" fill="none" />
              {[40, 200].map((x) => (
                <g key={x}>
                  <rect x={x - 12} y="88" width="24" height="47" rx="11" fill="#41556d" />
                  <rect x={x - 6} y="96" width="12" height="31" rx="5" fill="#acdaba" stroke="none" />
                </g>
              ))}
            </g>
          )}
        </g>
        {!mini && (
          <>
            {asleep ? (
              <text
                x="175"
                y="46"
                stroke="none"
                fill="#4f6076"
                className="floaty"
                fontWeight="800"
                fontSize="23"
              >
                z Z
              </text>
            ) : mood === 'think' ? (
              <g className="floaty" fill="#fff" strokeWidth="2.5">
                {[0, 1, 2].map((i) => (
                  <circle cx={160 + 20 * i} cy={34 - 5 * i} r="6" key={i} />
                ))}
              </g>
            ) : mood === 'groove' || mood === 'drum' ? (
              <g className="floaty" fill="#46725a" stroke="white" strokeWidth="2">
                <path d="M186 17l28-6v26a9 8 0 1 1-6-8V20l-16 4v19a9 8 0 1 1-6-8z" />
              </g>
            ) : happy ? (
              <path
                className="floaty"
                fill="#ff6c69"
                strokeWidth="3"
                d="M190 33C175 17 161 37 190 54C220 37 205 17 190 33Z"
              />
            ) : mood === 'listen' ? (
              <path
                className="floaty"
                d="M210 65q13 11 0 22m9-30q22 20 0 38"
                fill="none"
                stroke="#226a54"
              />
            ) : null}
          </>
        )}
      </g>
    </svg>
  )
}
export function Floating() {
  const [state, set] = useState({ index: Number(localStorage.pet || 0), mood: 'idle', level: 0 })
  const [display, setDisplay] = useState('')
  const [music, setMusic] = useState(false)
  const [moving, setMoving] = useState(false)
  const [idle, setIdle] = useState('')
  const surface = useRef()
  useEffect(
    () =>
      window.kibi.on('rhythm', (v) => {
        if (v.state === 'beat') {
          const svg = surface.current?.querySelector('svg.groove')
          if (
            !svg ||
            document.body.classList.contains('quiet') ||
            matchMedia('(prefers-reduced-motion: reduce)').matches
          )
            return
          svg.animate(
            [
              { transform: 'translateY(0)' },
              { transform: 'translateY(-' + (2 + 5 * v.strength) + '%)' },
              { transform: 'translateY(0)' },
            ],
            { duration: 250, easing: 'ease-out' },
          )
        } else setMusic(v.state === 'playing')
      }),
    [],
  )
  useEffect(() => {
    if (state.quiet || state.mood !== 'idle' || music) return
    let finish
    const interval = setInterval(() => {
      setIdle(['stretch', 'peek', 'wave'][Math.floor(Math.random() * 3)])
      finish = setTimeout(() => setIdle(''), 2000)
    }, 42000)
    return () => {
      clearInterval(interval)
      clearTimeout(finish)
      setIdle('')
    }
  }, [state.quiet, state.mood, music])
  const drag = useRef(),
    timer = useRef()
  useEffect(
    () =>
      window.kibi.on('avatar', (v) => {
        document.body.classList.toggle('quiet', !!v.quiet)
        set(v)
      }),
    [],
  )
  useEffect(() => {
    let pass = true
    window.kibi.ui('pass', true)
    window.kibi.ui('avatarReady')
    const detect = (e) => {
      const over = !!document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest('.creature,.floatTarget .floaty')
      const next = !over && !drag.current
      if (next !== pass) {
        pass = next
        window.kibi.ui('pass', pass)
      }
    }
    window.addEventListener('mousemove', detect)
    const unsubscribe = window.kibi.on('hover', detect)
    return () => {
      unsubscribe()
      window.removeEventListener('mousemove', detect)
    }
  }, [])
  function wave(duration) {
    clearTimeout(timer.current)
    setDisplay('wave')
    timer.current = setTimeout(() => setDisplay(''), duration)
  }
  useEffect(() => window.kibi.on('revealPet', () => wave(1800)), [])
  function petTap() {
    wave(700)
    window.kibi.ui('command', { kind: 'tap' })
    window.kibi.ui('quick')
  }
  return (
    <div
      className="floating"
      onContextMenu={(e) => {
        e.preventDefault()
        window.kibi.ui('menu')
      }}
    >
      <button
        className="floatTarget"
        aria-label="Desktop pet"
        ref={surface}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') petTap()
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          drag.current = { x: e.clientX, y: e.clientY, sx: e.screenX, sy: e.screenY }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const v = drag.current
          if (!v) return
          if (v.moving || Math.hypot(e.screenX - v.sx, e.screenY - v.sy) > 5) {
            v.moving = true
            setMoving(true)
            window.kibi.ui('movePet', v)
          }
        }}
        onPointerUp={() => {
          if (drag.current && !drag.current.moving) petTap()
          setMoving(false)
          drag.current = null
        }}
        onPointerCancel={() => {
          drag.current = null
          setMoving(false)
        }}
      >
        <Pet
          {...state}
          mood={
            moving
              ? 'carry'
              : display ||
                (state.mood === 'idle'
                  ? music && !state.quiet
                    ? 'groove'
                    : idle || 'idle'
                  : state.mood)
          }
        />
      </button>
    </div>
  )
}
