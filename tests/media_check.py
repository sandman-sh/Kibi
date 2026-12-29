"""Optional live playback probe using Kibi's own short sound effect."""
import asyncio
from pathlib import Path
from winrt.windows.foundation import Uri
import winrt.windows.media
modules = Path('.testdata/media-modules/winrt/windows/media')
if modules.is_dir():
    winrt.windows.media.__path__.append(str(modules.resolve()))
from winrt.windows.media.playback import MediaPlayer, MediaPlaybackState
from winrt.windows.media.core import MediaSource

async def probe():
    player = MediaPlayer()
    player.volume = .055
    player.source = MediaSource.create_from_uri(Uri(Path("public/chime.wav").resolve().as_uri()))
    player.is_looping_enabled = True
    try:
        player.play()
        await asyncio.sleep(3.5)
        assert player.playback_session.playback_state == MediaPlaybackState.PLAYING
        player.pause()
    finally:
        player.close()

asyncio.run(probe())
