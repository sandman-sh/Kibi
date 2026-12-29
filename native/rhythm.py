"""Report a pulse, never audio samples, app names, or track information."""
import asyncio
import os
import sys
import time
import ctypes
import json

def emit(state, strength=0):
    print(json.dumps({"state":state, "strength":round(strength,2)}), flush=True)

def meter():
    try:
        from pycaw.pycaw import AudioUtilities, IAudioMeterInformation
        device = AudioUtilities.GetSpeakers()
        return device._dev.Activate(IAudioMeterInformation._iid_,1,None).QueryInterface(IAudioMeterInformation)
    except Exception:
        return None

async def listen():
    from winrt.windows.media.control import GlobalSystemMediaTransportControlsSessionManager as Manager
    from winrt.windows.media.control import GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status
    sessions = await Manager.request_async()
    levels = meter()
    parent = ctypes.windll.kernel32.OpenProcess(0x100000,False,os.getppid())
    state = ''
    last_peak = last_beat = update = renew = 0
    average = 0.0
    playing = False
    while not parent or ctypes.windll.kernel32.WaitForSingleObject(parent,0)==258:
        now = time.monotonic()
        if now >= update:
            update = now + .8
            try:
                playing = any(s.get_playback_info().playback_status==Status.PLAYING for s in sessions.get_sessions())
            except Exception:
                playing = False
        if now >= renew:
            renew = now+18
            levels = meter()
        try:
            peak = levels.GetPeakValue() if levels else 0
        except Exception:
            levels = None
            peak = 0
        if peak > .001:
            last_peak = now
        dancing = playing and (levels is None or now-last_peak<1.6)
        current = "playing" if dancing else "ready"
        if state != current:
            state = current
            emit(state)
        if dancing and peak > max(.012, average*1.18) and now-last_beat>.24:
            emit("beat", min(1,peak*2))
            last_beat = now
        average = .82*average + .18*peak
        await asyncio.sleep(.035 if playing else .65)

if __name__ == "__main__":
    try:
        asyncio.run(listen())
    except (BrokenPipeError,KeyboardInterrupt):
        pass
    except Exception:
        emit("unavailable")
