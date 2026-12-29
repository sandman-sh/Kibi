const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
module.exports = async function ({ app, main, pet, quick, config, menu, petOnly }) {
  const dir = path.resolve('.testdata')
  fs.mkdirSync(dir, { recursive: true })
  const write = (v) => fs.appendFileSync(path.join(dir, 'report.txt'), String(v) + '\n')
  fs.writeFileSync(path.join(dir, 'report.txt'), '')
  for (const win of [main, pet, quick])
    win.webContents.on('console-message', (event) => {
      if (event.level === 'error') write('Error ' + event.message.slice(0, 150))
    })
  const js = (x) => main.webContents.executeJavaScript(x)
  const click = async (text) => {
    await js(
      'Array.from(document.querySelectorAll("button")).find(b=>b.textContent.trim()===' +
        JSON.stringify(text) +
        ').click()',
    )
    await delay(250)
  }
  const screen = async (w, k) => {
    const snap = await w.webContents.capturePage()
    fs.writeFileSync(path.join(dir, k + '.png'), snap.toPNG())
    return snap
  }
  try {
    await Promise.all(
      [main, pet].map((w) => new Promise((done) => w.webContents.once('did-finish-load', done))),
    )
    await delay(1400)
    assert.ok(pet.isVisible() && pet.isAlwaysOnTop())
    if (petOnly) {
      assert.equal(main.isVisible(), false)
      write('Pet-only startup passed')
      assert.ok(pet.getSize()[0] < 94)
      main.webContents.setAudioMuted(true)
      const q = (code) => quick.webContents.executeJavaScript(code)
      const qclick = async (label) => {
        await q(
          'Array.from(document.querySelectorAll("button")).find(b=>b.title===' +
            JSON.stringify(label) +
            '||b.textContent.trim()===' +
            JSON.stringify(label) +
            ').click()',
        )
        await delay(300)
      }
      pet.webContents.sendInputEvent({
        type: 'mouseDown',
        x: 44,
        y: 51,
        button: 'left',
        clickCount: 1,
      })
      pet.webContents.sendInputEvent({
        type: 'mouseUp',
        x: 44,
        y: 51,
        button: 'left',
        clickCount: 1,
      })
      await delay(750)
      assert.ok(quick.isVisible() && !main.isVisible(), 'Pet click opens quick chat only')
      await screen(quick, 'quick')
      const switchLanguage = async (code) => {
        await q(
          '(()=>{const el=document.querySelector("select.languageChoice");el.value=' +
            JSON.stringify(code) +
            ';el.dispatchEvent(new Event("change",{bubbles:true}))})()',
        )
        await delay(180)
        assert.equal(await js('JSON.parse(localStorage.preferences).language'), code)
      }
      assert.equal(await q('document.querySelector("select.languageChoice").options.length'), 25)
      await switchLanguage('hinglish')
      await screen(quick, 'hinglish')
      assert.ok(await q('document.querySelector("textarea").placeholder.includes("poochho")'))
      await switchLanguage('ur')
      await qclick('Pet controls')
      assert.ok(await q(`!!document.querySelector('select[aria-label="Spoken translation"]')`))
      await screen(quick, 'urdu-settings')
      await qclick('Back to chat')
      await switchLanguage('hi')
      assert.ok(await q('document.querySelector("textarea").placeholder.includes("पूछो")'))
      await switchLanguage('en')
      write(
        'Language picker has Auto and 24 choices. Hindi, Hinglish and Urdu settings synchronized.',
      )
      const desktop = require('electron').screen.getPrimaryDisplay().workArea
      const initial = pet.getBounds()
      pet.setPosition(desktop.x + 2, desktop.y + 2)
      await delay(260)
      const panel = quick.getBounds()
      assert.ok(panel.y >= desktop.y + initial.height - 10 && panel.x >= desktop.x)
      assert.ok(
        panel.x + panel.width <= desktop.x + desktop.width &&
          panel.y + panel.height <= desktop.y + desktop.height,
      )
      pet.setPosition(initial.x, initial.y)
      write('Chat changed sides at the display edge.')
      await delay(200)
      await qclick('Pet controls')
      await screen(quick, 'preferences')
      await qclick('Back to chat')
      await qclick('Play')
      await screen(quick, 'play')
      await qclick('Treat')
      await delay(340)
      await screen(pet, 'treat')
      await qclick('Back to chat')
      const type = async (value) => {
        await q(
          '(()=>{const el=document.querySelector("textarea");Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(el,' +
            JSON.stringify(value) +
            ');el.dispatchEvent(new Event("input",{bubbles:true}))})()',
        )
        await delay(250)
      }
      await qclick('Pet tools')
      await screen(quick, 'tools')
      await qclick('Take a note')
      assert.equal(await q('document.querySelector("textarea").value'), 'Note: ')
      await type('Note: test from chat')
      await qclick('Send message')
      assert.ok(await js('localStorage.notes.includes("test from chat")'))
      await type('replace test from chat with changed text in my notes')
      await qclick('Send message')
      assert.ok(await js('localStorage.notes.includes("changed text")'))
      await type('undo note edit')
      await qclick('Send message')
      assert.ok(await js('localStorage.notes.includes("test from chat")'))
      await qclick('New chat')
      assert.equal(await q('document.querySelectorAll(".qmessage").length'), 0)
      await qclick('History')
      await q('document.querySelector(".chatList button").click()')
      await delay(340)
      assert.ok(await q('document.querySelector(".qlog").innerText.includes("test from chat")'))
      await qclick('Clear chat')
      await qclick('Cancel')
      assert.ok(await q('!!document.querySelector(".qlog")'))
      await qclick('Clear chat')
      await qclick('Confirm clear')
      assert.equal(await q('document.querySelectorAll(".qmessage").length'), 0)
      assert.ok(await js('localStorage.notes.includes("test from chat")'))
      write('New chat, history, resume, cancel and clear passed in quick chat.')
      await type('Remember my idea')
      await qclick('Save note')
      assert.ok(await js('localStorage.notes.includes("Remember my idea")'))
      await type('Quick task')
      await qclick('Add task')
      assert.ok(await js('localStorage.tasks.includes("Quick task")'))
      assert.ok(await js('localStorage.notes.includes("Remember my idea")'))
      await qclick('Focus')
      await qclick('5 min')
      await qclick('Start focus')
      assert.ok(await js('JSON.parse(localStorage.timer).end>Date.now()'))
      await qclick('Pause')
      await qclick('25 min')
      await qclick('Back to chat')
      await type('Hello Kibi')
      if (!config().ready) {
        await qclick('Send message')
        assert.ok(await q('document.body.innerText.includes("Connect AI")'))
        await qclick('Custom provider')
        await screen(quick, 'custom-provider')
        const received = []
        const server = require('node:http').createServer(async (req, res) => {
          let body = ''
          for await (const chunk of req) body += chunk
          received.push(JSON.parse(body))
          const system = received.at(-1).messages[0].content
          const content = system.includes('study mind map')
            ? JSON.stringify({
                title: 'Physics',
                branches: [{ label: 'Force', points: ['Gravity'] }],
              })
            : system.includes('organized note')
              ? 'Physics summary'
              : 'Loopback response'
          res.end(JSON.stringify({ choices: [{ message: { content } }] }))
        })
        await new Promise((done) => server.listen(0, '127.0.0.1', done))
        try {
          const url = 'http://127.0.0.1:' + server.address().port + '/v1'
          await q(
            '(()=>{const form=document.querySelector(".connection"); const fields=form.querySelectorAll("input");const values=' +
              JSON.stringify([url, 'test-model']) +
              ';values.forEach((value,i)=>{const el=fields[i];Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}))})})()',
          )
          await delay(200)
          await qclick('Test connection')
          assert.ok(await q('document.body.innerText.includes("Connected to")'))
          assert.equal(received[0].messages.length, 1)
          assert.ok(!JSON.stringify(received[0]).includes('Hello Kibi'))
          await qclick('Save settings')
          await delay(250)
          assert.equal(config().provider, 'custom')
          assert.equal(await q('document.querySelector("textarea").value'), 'Hello Kibi')
          await qclick('Send message')
          await delay(250)
          assert.equal(received[1].model, 'test-model')
          assert.equal(received[1].messages[0].role, 'system')
          assert.ok(await q('document.body.innerText.includes("Loopback response")'))
          assert.ok(!main.isVisible())
          await switchLanguage('auto')
          for (const [message, expected] of [
            ['mujhe physics samjhao', 'Roman letters'],
            ['यह क्या है', 'Hindi in Devanagari'],
            ['Explain the solar system', 'English in Latin'],
          ]) {
            await type(message)
            await qclick('Send message')
            const last = received.at(-1)
            assert.ok(last.messages[0].content.includes(expected))
            assert.ok(!JSON.stringify(last).includes('test from chat'))
          }
          write('Auto language, private notes, pet tools and local commands passed.')
          await type('make notes on physics')
          await qclick('Send message')
          assert.ok(await js('localStorage.notes.includes("Physics summary")'))
          await type('physics ka mind map banao')
          await qclick('Send message')
          assert.ok(await js('localStorage.mindMaps.includes("Gravity")'))
          assert.ok(await q('document.body.innerText.includes("Open mind map")'))
          await type('Add branch: Thermodynamics')
          await qclick('Send message')
          assert.ok(await js('localStorage.mindMaps.includes("Thermodynamics")'))
          write('Generated notes and mind map saved from the pet.')
          if (process.argv.includes('--use-fake-device-for-media-stream')) {
            const audio = await js('window.kibi.invoke("localVoice","Loopback response")')
            const realFetch = global.fetch
            const calls = []
            try {
              global.fetch = async (url, options) => {
                if (!url.startsWith('https://api.sarvam.ai/')) return realFetch(url, options)
                if (url.endsWith('/speech-to-text')) {
                  calls.push([
                    options.body.get('mode'),
                    options.body.get('language_code'),
                    options.body.get('file').size,
                  ])
                  return Response.json({
                    transcript: 'Tell me about optics',
                    language_code: 'en-IN',
                  })
                }
                const payload = JSON.parse(options.body)
                calls.push([payload.text, payload.language_code])
                return Response.json({ audios: [audio] })
              }
              await js('window.kibi.invoke("setKeys",{sarvam:"offline-test"})')
              await js('window.dispatchEvent(new Event("focus"))')
              await delay(300)
              await type('Keep this unsent draft')
              const talk = menu().find((m) => m.label?.startsWith('Talk to Kibi')).click
              talk()
              await delay(900)
              assert.ok(
                await q('document.body.innerText.includes("Pause to send")'),
                'Voice turn starts',
              )
              await screen(quick, 'listening')
              talk()
              await delay(700)
              assert.deepEqual(calls[0]?.slice(0, 2), ['codemix', 'unknown'])
              assert.ok(calls[0][2] > 0)
              assert.deepEqual(calls[1], ['Loopback response', 'en-IN'])
              assert.equal(
                await q('document.querySelector("textarea").value'),
                'Keep this unsent draft',
              )
              assert.ok(await q('document.body.innerText.includes("Tell me about optics")'))
              await js('window.kibi.ui("stop")')
              await delay(250)
              write('Synthetic voice turn passed using isolated speech fixtures and no microphone.')
            } finally {
              global.fetch = realFetch
            }
          }
          await qclick('Pet controls')
          await qclick('API keys')
          await qclick('Meta AI')
          await qclick('Save settings')
          await delay(350)
          assert.equal(config().provider, 'meta')
          assert.ok(await q('!!document.querySelector("textarea")'))
          assert.ok(!(await q('document.body.innerText.includes("Loopback response")')))
          write('Custom provider test, quick chat, endpoint isolation and switch to Meta passed.')
        } finally {
          server.close()
        }
      }
      await type('')
      await qclick('Close quick chat')
      assert.ok(!quick.isVisible() && !main.isVisible())
      write('Quick chat, key prompt, timer, note and task passed.')
      write('Playback monitor: ' + (await js('window.kibi.invoke("status").then(v=>v.musicState)')))
      if (process.env.KIBI_CHECK_MEDIA === '1') {
        await delay(2100)
        const playback = require('node:util').promisify(require('node:child_process').execFile)(
          'python',
          ['tests/media_check.py'],
          { windowsHide: true },
        )
        let follows = false
        for (let t = 0; t < 22 && !follows; t++) {
          await delay(175)
          const mood = await pet.webContents.executeJavaScript(
            'document.querySelector(".pet").getAttribute("class")',
          )
          follows = mood.includes('groove')
          if (t % 4 === 0 || follows) write('Playback: ' + config().musicState + ' pose: ' + mood)
        }
        await screen(pet, 'music')
        await playback
        await delay(1250)
        const stopped = await pet.webContents.executeJavaScript(
          '!document.querySelector(".pet.groove")',
        )
        write('Media playback dance: ' + follows + ' / returned to idle: ' + stopped)
        assert.ok(follows && stopped)
      }
      menu()[0].click()
      await delay(400)
    }
    write('Voice shortcut: ' + config().voiceShortcut)
    await screen(main, 'home')
    const bar = await js(`(() => {
      const btn = document.querySelector('.petOnlyButton')
      const r = btn.getBoundingClientRect()
      const x = Math.max(0, Math.floor(r.left) - 120)
      return { visible: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('button') === btn,
        bounds: { x, y: 0, width: innerWidth - x, height: document.querySelector('header').offsetHeight } }
    })()`)
    assert.ok(bar.visible, 'Show pet only is visible and clickable')
    const controls = await main.webContents.capturePage(bar.bounds)
    fs.writeFileSync(path.join(dir, 'pet-button.png'), controls.toPNG())
    for (const source of ['title bar', 'native']) {
      menu()
        .find((item) => item.label === 'Hide pet')
        .click()
      await delay(150)
      assert.ok(!pet.isVisible())
      if (source === 'title bar') await js('document.querySelector(".frameBtns button").click()')
      else main.minimize()
      await delay(650)
      assert.ok(
        main.isMinimized() && pet.isVisible() && pet.isAlwaysOnTop() && !quick.isVisible(),
        source,
      )
      assert.ok(await pet.webContents.executeJavaScript('!!document.querySelector(".pet.wave")'))
      main.restore()
      await delay(400)
      assert.ok(main.isVisible() && !main.isMinimized())
    }
    write('Minimize and restore passed from title bar and native window with hidden pet.')
    const onlyPet = async () => {
      await click('Show pet only')
      assert.ok(!main.isVisible() && !quick.isVisible())
      assert.ok(pet.isVisible() && pet.isAlwaysOnTop())
      const a = require('electron').screen.getPrimaryDisplay().workArea
      const b = pet.getBounds()
      assert.ok(
        Math.abs(a.x + a.width - b.x - b.width - 18) < 3 &&
          Math.abs(a.y + a.height - b.y - b.height - 14) < 3,
      )
      assert.ok(await pet.webContents.executeJavaScript('!!document.querySelector(".pet.wave")'))
    }
    menu()
      .find((item) => item.label === 'Hide pet')
      .click()
    await delay(150)
    assert.equal(pet.isVisible(), false)
    await onlyPet()
    await screen(pet, 'pet-only')
    menu()[0].click()
    await delay(250)
    await js('window.kibi.ui("quick")')
    await delay(360)
    assert.ok(quick.isVisible())
    await onlyPet()
    menu()[0].click()
    await delay(300)
    app.emit('second-instance', {}, ['electron', '.', '--pet-only'])
    await delay(250)
    assert.ok(!main.isVisible() && pet.isVisible() && !quick.isVisible())
    menu()[0].click()
    await delay(1900)
    write('Show pet only passed from hidden, quick chat and repeat launch.')
    const overlay = await screen(pet, 'overlay')
    assert.ok(overlay.toBitmap().length > 15000)
    const alpha = overlay.toBitmap().filter((_, i) => i % 4 === 3)
    write('Transparent ratio: ' + alpha.filter((a) => a === 0).length / alpha.length)
    assert.ok(alpha.filter((a) => a === 0).length / alpha.length > 0.4)
    assert.ok(alpha.some((a) => a === 255))
    assert.equal(
      await pet.webContents.executeJavaScript(
        '!!document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest(".creature")',
      ),
      true,
    )
    assert.equal(
      await pet.webContents.executeJavaScript(
        '!!document.elementFromPoint(4,4)?.closest(".creature")',
      ),
      false,
    )
    write('Hit tests passed. F8 registered: ' + config().stop)
    if (process.env.KIBI_NO_CURSOR !== '1') {
      const exec = require('node:util').promisify(require('node:child_process').execFile)
      const { stdout } = await exec(
        'python',
        ['tests/overlay_check.py', String(pet.getNativeWindowHandle().readUInt32LE())],
        { windowsHide: true },
      )
      write(stdout.trim())
    }
    const sizes = menu().find((m) => m.label === 'Pet size').submenu
    sizes[0].click()
    await delay(240)
    assert.ok(pet.getSize()[0] < 70)
    sizes[3].click()
    await delay(240)
    assert.ok(pet.getSize()[0] > 126)
    sizes[1].click()
    write('Overlay size presets passed.')
    await click('Pip')
    await screen(pet, 'penguin')
    menu()
      .find((m) => m.label === 'Choose pet')
      .submenu[2].click()
    await delay(320)
    assert.ok(await js('document.querySelector(".petCaption h1").textContent==="Bun"'))
    await screen(pet, 'bunny')
    await click('Study room')
    await screen(main, 'study')
    await click('+ Add card')
    const fill = async (sel, value) =>
      js(
        '(()=>{const el=document.querySelector(' +
          JSON.stringify(sel) +
          ');Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),"value").set.call(el,' +
          JSON.stringify(value) +
          ');el.dispatchEvent(new Event("input",{bubbles:true}))})()',
      )
    await fill('input[placeholder="Question"]', 'What is 2 + 2?')
    await fill('textarea[placeholder="Answer"]', '4')
    await click('Save card')
    assert.ok(await js('document.body.innerText.includes("What is 2 + 2?")'))
    await click('Got it')
    assert.ok(await js('document.body.innerText.includes("1 learned")'))
    await click('Workspace')
    await fill('input[placeholder="Add a task"]', 'Review test')
    await js('document.querySelector("form").requestSubmit()')
    await click('Review test')
    await click('Start focus')
    await delay(1100)
    await screen(main, 'work')
    assert.ok(await js('document.body.innerText.includes("1 of 2 done")'))
    await click('Notebook')
    if (!(await js('!!document.querySelector(\'textarea[placeholder^="Capture"]\')')))
      await click('Working notes')
    await fill('textarea[placeholder^="Capture"]', 'Test the notebook')
    await delay(250)
    assert.ok(await js('localStorage.notes.includes("Test the notebook")'))
    await click('Mind maps')
    await fill('.mapTopic', 'Water cycle')
    await click('Blank map')
    await fill('.maps textarea', 'Evaporation\n  Solar heat\nCondensation\nPrecipitation')
    await delay(250)
    assert.ok(await js('localStorage.mindMaps.includes("Solar heat")'))
    assert.equal(await js('document.querySelectorAll(".mapCanvas li").length'), 5)
    await screen(main, 'maps')
    await click('Add to notes')
    assert.ok(await js('localStorage.notes.includes("Solar heat")'))
    await click('Desktop assist')
    await screen(main, 'control')
    await click('Companion')
    await fill('textarea[aria-label="Message"]', 'Click on the search bar')
    await delay(150)
    await js('document.querySelector(".composeTools .send").click()')
    await delay(450)
    assert.equal(
      await js('document.querySelector(\'input[aria-label="Requested action"]\')?.value'),
      'Click on the search bar',
    )
    write('Chat goal reached Desktop assist without capturing the screen.')
    await click('New chat')
    await click('History')
    await js('document.querySelector(".chatList button").click()')
    await delay(300)
    assert.ok(await js('document.body.innerText.includes("Click on the search bar")'))
    await click('Clear chat')
    await click('Confirm clear')
    assert.equal(await js('JSON.parse(localStorage.history).length'), 0)
    write('Full chat history and clear passed.')
    await click('Settings')
    await screen(main, 'settings')
    await js('document.querySelector(".voiceInfo").scrollIntoView({block:"center"})')
    await delay(300)
    await screen(main, 'language-settings')
    await js('document.querySelector(".page").scrollTop=0')
    await delay(200)
    await click('Custom provider')
    await screen(main, 'custom-settings')
    await click('Meta AI')
    const size = await js(
      'window.kibi.invoke("localVoice","A little time to focus.").then(s=>s.length)',
    )
    assert.ok(size > 5000)
    write('Windows speech OK. Encoded length ' + size)
    await click('Companion')
    main.setSize(900, 660)
    await delay(650)
    await screen(main, 'small')
    write('PASS')
    app.quit()
  } catch (e) {
    write(e.stack)
    app.exit(1)
  }
}
