![Kibi — Your desktop companion for Windows. Pip wears headphones, Miso waves and Bun wears glasses in a sunny meadow.](docs/kibi-banner.png)

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#using-kibi">Using Kibi</a> ·
  <a href="#ai-connections">AI connections</a> ·
  <a href="#language-and-voice">Language and voice</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#troubleshooting">Troubleshooting</a>
</p>

**Kibi** is a Windows desktop pet that helps you study, organize work, and understand what’s on your screen. Click Miso, Pip, or Bun to open a small chat beside the pet. You can save a thought, start a focus timer, or ask a question without leaving your current window.

## Quick start

**Want just the pet?** Click **–** at the top right to minimize Kibi and bring your pet to the bottom-right corner of the primary screen, even if you hid it earlier. Click Kibi on the taskbar to restore the window.

The green **Show pet only** button between **Focus** and **–** also brings your pet to that corner and hides the app from the taskbar. Click the tray paw to reopen Kibi. Drag the pet to move it.

![Kibi top-right controls with Show pet only between Focus and Minimize](docs/Kibi-controls.png)

Next time, double-click [Open Kibi.cmd](Open%20Kibi.cmd) to start in pet-only mode. Press <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>K</kbd> to open quick chat.

### First launch from source

Use Windows with PowerShell, **Node.js 22.12 or newer** with npm, and **Python 3.11 or newer** with pip and Tk. Open PowerShell in the folder containing [package.json](package.json).

```powershell
npm ci
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r native\requirements.txt
npm run build
npm start
```

The first launch downloads Electron. Kibi finds `.venv` automatically. For a pet-only launch from PowerShell, quit Kibi and run `npm start -- --pet-only`.

**Try it without an API key.** Click the pet, type a reminder, and choose **Add task**. Open **Workspace** to find it there. Notes, manual flashcards, focus timers, pet animations, and local desktop controls also work without an AI connection.

## Using Kibi

**New chat** saves the current conversation or text draft and opens an empty chat. **History** lets you search saved titles and reopen a conversation. **Clear chat** asks for confirmation, then removes the current messages and draft. Saved notes, tasks, mind maps and other conversations stay in place. The button is disabled when there is nothing to clear.

Find these buttons below the Kibi logo in the main window or directly above the messages in quick chat. Each AI provider has separate local history. The active conversation keeps its latest 80 messages.

<p align="center">
  <img src="docs/quick-chat.png" width="32%" align="top" alt="Quick chat with a language selector, screen capture and microphone controls">
  <img src="docs/play.png" width="32%" align="top" alt="Play menu with nine pet interactions">
  <img src="docs/pet-controls.png" width="32%" align="top" alt="Pet controls for size, sound, movement and language">
</p>

| Where | What you can do |
| --- | --- |
| **Quick chat** | Send a message, dictate a draft, attach a screen capture, or turn a draft into a note or task. Expand the panel to continue in the full app. |
| **Study room** | Import a document, ask for an explanation, or take a quiz. Create and review flashcards, mark what you know, and export a CSV. |
| **Workspace** | Turn meeting notes into tasks, draft a follow-up, or start a 5, 15, 25, or 50 minute focus session. |
| **Notebook** | Save replies, edit working notes, pin preferences, and export Markdown. Workspace and Notebook share the same working notes. |
| **Mind maps** | Create a blank map or generate one from a topic or your working notes. Edit the outline, collapse branches, zoom, add to notes, or export Markdown. |
| **Pet controls** | Switch pets, choose one of four sizes, reduce motion, adjust effects volume, or enable dancing during media playback. |

Study room accepts PDFs with selectable text and UTF-8 text, Markdown, CSV, and log files. Kibi reads up to 18 MB per file and uses the first 30,000 characters.

### Shortcuts

| Action | Control |
| --- | --- |
| Minimize and show the pet | **–** in the top bar or minimize Kibi from Windows |
| Show only the pet | **Show pet only** in the top bar or the tray menu |
| Show or hide quick chat | Click the pet or press <kbd>Ctrl</kbd> + <kbd>Alt</kbd> + <kbd>K</kbd> |
| Talk and hear a reply | <kbd>Alt</kbd> + <kbd>Space</kbd> or **Talk** in quick chat |
| Move the pet | Drag it to a new position |
| Open the pet menu | Right-click the pet or the paw icon in the system tray |
| Send a message / insert a line break | <kbd>Enter</kbd> / <kbd>Shift</kbd> + <kbd>Enter</kbd> |
| Go back or dismiss quick chat | <kbd>Esc</kbd> |
| Open Desktop assist | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Space</kbd> |
| Interrupt an action, recording, speech, or AI request | <kbd>F8</kbd> |

Closing the main window keeps the pet running. Choose **Quit Kibi** from the pet or tray menu to exit.

### Pet tools

Click the pet or press **Ctrl+Alt+K** and select the brain icon in quick chat. Choose a command to edit, or type or speak a request directly. Use a fresh message without attachments for commands.

<p align="center">
  <img src="docs/pet-tools.png" width="29%" align="top" alt="Pet tools with quick commands">
  <img src="docs/mind-maps.png" width="66%" align="top" alt="An editable mind map in Notebook">
</p>

| Goal | Example messages |
| --- | --- |
| Save and find notes | “Note: bring my lab book”, “Note karo kal exam hai”, “Find exam in my notes”, “Read my notes” |
| Edit working notes | “Replace Tuesday with Wednesday in my notes”, “Undo note edit” |
| Generate study material | “Make notes on optics”, “Photosynthesis ka mind map banao”, “Map my notes” |
| Manage maps | “Show my mind maps”, “Add branch: Gravity”, “Rename mind map to Mechanics” |
| Manage tasks and focus | “Add task: review physics”, “Show tasks”, “Complete task 1”, “Start a 25 minute timer”, “Pause timer” |
| Launch an app or site | “Open Notepad”, “Calculator kholo”, “Open github.com” |
| Search and navigate | “Search YouTube for optics”, “New tab”, “Next tab”, “Go back”, “Scroll down”, “Zoom in” |
| Type or listen | “Type: Meeting at noon”, “Read aloud: Your presentation starts in five minutes” |

Direct commands use local phrase matching. Ordinary chat and generating study material need an AI provider. Working notes are shared with that provider when you choose **Generate from working notes** or ask to map them. Local tool messages are excluded from later AI chat context. Note replacement requires one exact match. Undo is available for the last pet edit until the notes change or Kibi restarts. Branch and rename commands apply to the selected map or the newest map.

Use an exact Windows Start menu shortcut name for installed apps. Check the destination before approving a launch. Bring the target app or browser to the front before opening quick chat for keyboard commands. Confirm the displayed window and input each time. For mouse actions, say “Click on the search bar” or “Search पर क्लिक करो”. Kibi opens **Desktop assist** with your goal filled in. Capture and check the screen before requesting an AI suggestion.

### Desktop assist

1. Put the window you want to work with on your primary display. Open **Desktop assist** and choose **Capture**. Kibi hides its windows while it takes the snapshot.
2. Select a point in the preview. Try **Point only** first to check the target. For an AI suggestion, enter a goal and select **Suggest**.
3. Review the action and target window. Choose **Allow once** to perform one input, then capture again before the next action.

> **Review every action.** A window can change after capture. Kibi rejects captures older than 90 seconds and checks the foreground window before acting. F8 can interrupt an action in progress, but it cannot undo input already delivered.

## AI connections

Open **Settings → API connections** or **Quick chat → Pet controls → API keys**. Choose a provider, enter its details, and select **Test connection**. The test sends a short prompt without your chat history or attachments. Select **Save settings** to apply the connection.

| Service | Setup |
| --- | --- |
| [Meta AI](https://dev.meta.ai/) | Default chat provider. Enter a Meta API key. The default model is `muse-spark-1.3`. |
| **Custom provider** | Enter an OpenAI-compatible Chat Completions base URL, the exact model ID, and a bearer key if required. Local servers can accept an empty key. |
| [Sarvam AI](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe) | Add a separate voice key for dictation, speech synthesis, and optional spoken translation. |

Screen questions and action suggestions require a model that accepts images. Flashcards, task extraction, and action suggestions require reliable JSON output. Provider requests, including connection tests and voice previews, may use credits.

<details>
<summary><strong>Configure providers with an environment file</strong></summary>

Copy [.env.example](.env.example) to `.env` in the project root if the file does not already exist. Keep existing credentials when updating it. Select **Refresh** in Settings after editing.

```dotenv
LLM_PROVIDER=meta
META_API_KEY=
META_MODEL=muse-spark-1.3
SARVAM_API_KEY=

# Set LLM_PROVIDER=custom to use these fields
LLM_BASE_URL=
LLM_MODEL=
LLM_API_KEY=
```

Include any version path, such as `/v1`, in the base URL. Kibi appends `/chat/completions` and also accepts the full endpoint. Remote connections require HTTPS. HTTP is supported for `localhost`, `127.0.0.1`, and `[::1]`.

Changing the custom endpoint in the form clears its saved key. When editing `.env` manually, replace or clear `LLM_API_KEY` when changing endpoints.

</details>

## Language and voice

Choose **Auto** in either chat window to match each message. Try “Mujhe gravity samjhao”, then “What is gravity?” Auto uses the current message and, for voice, [Sarvam language detection](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe). Short phrases and shared scripts can be ambiguous. Select a fixed language to override Auto. There are 24 fixed choices including English, Hindi, Roman Hinglish, and the other scheduled Indian languages.

- **Voice conversation** — Press **Alt+Space** or click **Talk** in quick chat. Speak, then pause briefly or press again. Kibi sends that turn automatically and reads the reply. F8 cancels. The microphone stops after one turn, with a 28-second limit. If the shortcut is occupied, Kibi tries **Ctrl+Alt+Space**. The active shortcut appears in Settings and the pet menu.
- **Dictation** — Click the microphone, speak and click it again. Review the draft before you send it.
- **Text to speech** — Type a draft and choose **Read** in quick chat or the read-draft icon in full chat. Use the speaker under a reply to play it, or enable spoken replies for regular chat. [Sarvam speech](https://docs.sarvam.ai/api-reference/text-to-speech/convert) needs a voice key. English read-aloud also works locally with Windows speech.

| Speech option | Languages |
| --- | --- |
| [Native read-aloud](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/set-the-language) | Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu |
| [Spoken translation](https://docs.sarvam.ai/api-reference/text/translate-text) | Assamese, Bodo, Dogri, Kashmiri, Konkani, Maithili, Manipuri, Nepali, Sanskrit, Santali, Sindhi, Urdu |
| **Hinglish** | Chat and dictate in Roman letters. Kibi prepares Hindi pronunciation separately for read-aloud. |

For languages without a native voice, **Text only** is the default. Choose **Speak in Hindi** or **Speak in English** to hear a translation while keeping the original text on screen. English read-aloud can also use Windows speech when no Sarvam key is configured.

**Warm · Feminine** uses feminine first-person grammar where appropriate. **Neutral · Direct** uses a more matter-of-fact tone. You can preview a voice and keep your choice when switching pets.

## Privacy

| Feature | How Kibi handles your data |
| --- | --- |
| **Chat** | The selected provider receives your request, up to ten recent messages, attachments, and enabled pinned memories. Chat history is separate for each endpoint. |
| **Documents** | Kibi reads files locally. Asking about a document or generating cards or tasks sends the selected source text to your provider. |
| **Screen** | Captures are taken on demand and held in memory. Sending an attached screenshot or choosing **Suggest** shares the image with your provider. Check the preview for sensitive information first. |
| **Voice** | Dictation sends recorded audio to Sarvam. Cloud read-aloud sends up to 2,400 characters. Hinglish pronunciation and spoken translation use additional Sarvam requests. |
| **Music reactions** | Kibi checks Windows media playback and output levels locally. This feature uses no microphone and stores no audio. |

Kibi stores chats, notes, mind maps, cards, tasks, and preferences in your Windows profile. **Settings → Clear local data** removes that local app data. Exported files, the pet position, and API keys remain.

**Keep `.env` private.** It contains plain-text credentials and is excluded from Git. Never attach it to an issue or include it in a shared project archive.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Kibi asks for a key you already saved | Check the selected provider and open **Settings → Open .env**. Confirm the key is in this project’s root beside `package.json`. Select **Refresh**, then **Test connection**. |
| The pet is hidden or off-screen | Right-click the tray paw and choose **Show pet only** to bring it back to the bottom right. |
| Desktop control is disabled | Close any app that has reserved F8, then quit and reopen Kibi. The stop shortcut must be available before input is enabled. |
| The desktop helper is unavailable | Run the Python installation step again from the project root and confirm `.venv\Scripts\python.exe` exists. |
| The pet does not dance | Enable **Dance to music**, turn off **Reduce motion**, and use a player that publishes a Windows media session. **Play → Dance** works manually. |
| A frontend change is missing | Quit Kibi, run `npm run build`, and restart with `npm start`. |

## Development

The [Electron main process](main.cjs) manages windows, hotkeys, and input approval. A [preload bridge](preload.cjs) connects it to the [React interface](src/main.jsx). [Provider settings](providers.cjs), [AI requests](services.cjs), and [language handling](languages.cjs) are separate from the [Windows desktop helper](native/bridge.py).

| Command | Coverage |
| --- | --- |
| `npm test` | Input validation, language routing, provider isolation, and request formatting |
| `npm run test:windows` | Electron windows, quick chat, provider switching, transparency, timers, storage, and local speech in an isolated profile |
| `npm run test:native` | Screen capture, PDF and text extraction, clicking, dragging, Unicode typing, and the stop flag in a temporary test window |

For the Windows tests, make the virtual environment available to the test scripts in this PowerShell session.

```powershell
$env:Path = "$PWD\.venv\Scripts;$env:Path"
```

Quit the running app before the Windows tests so the global shortcuts are free. The window test moves the pointer briefly and writes screenshots and a report to `.testdata`. The native test covers the primary display and sends input to its own test field. Leave the mouse and keyboard idle until it finishes.

<details>
<summary><strong>Run the optional playback test</strong></summary>

Pause other media first. The test plays Kibi’s chime quietly and checks that the pet dances during playback and returns to idle afterward.

```powershell
python -m pip install winrt-Windows.Media.Playback winrt-Windows.Media.Core winrt-Windows.Media
$env:KIBI_CHECK_MEDIA = '1'
try {
    npm run test:windows
} finally {
    Remove-Item Env:KIBI_CHECK_MEDIA
}
```

</details>
