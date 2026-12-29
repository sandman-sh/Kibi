const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('kibi', {
  async invoke(name, data) {
    const r = await ipcRenderer.invoke('call', name, data)
    if (r.error) throw Error(r.error)
    return r.value
  },
  ui: (name, data) => ipcRenderer.send('ui', name, data),
  on(name, fn) {
    if (
      ![
        'visible',
        'open',
        'interrupt',
        'avatar',
        'revealPet',
        'hover',
        'pick',
        'sync',
        'command',
        'quickFocus',
        'rhythm',
        'bounds',
        'quickVisibility',
        'preview',
      ].includes(name)
    )
      throw Error('Unknown event.')
    const callback = (_, payload) => fn(payload)
    ipcRenderer.on(name, callback)
    return () => ipcRenderer.removeListener(name, callback)
  },
})
