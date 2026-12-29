"""Run interactively on Windows. All input is targeted at this test's own text field."""
import os
import sys
import tempfile
import tkinter as tk
import ctypes
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "native"))
from bridge import active, capture, operate, document, u, w
import pymupdf
u.SetForegroundWindow.argtypes = [w.HWND]

with tempfile.TemporaryDirectory() as folder:
    txt = Path(folder, "notes.txt")
    txt.write_text("हैलो" * 8000, encoding="utf8")
    output = document(str(txt))
    assert output["shortened"] and len(output["text"]) == 30000
    pdf = Path(folder, "page.pdf")
    with pymupdf.open() as doc:
        doc.new_page().insert_text((72, 72), "Study material")
        doc.save(pdf)
    assert document(str(pdf))["text"].strip() == "Study material"
    print("Document limits, Unicode and PDF extraction passed.")
    stop = Path(folder, "abort")
    root = tk.Tk()
    root.title("Kibi input verification")
    root.configure(bg="#22493d")
    root.attributes("-fullscreen", True)
    root.attributes("-topmost", True)
    entry = tk.Entry(root, font=("Segoe UI", 20))
    entry.place(relx=.25, rely=.42, relwidth=.5, relheight=.16)
    tk.Label(root, text="Kibi is testing input in this temporary field", bg="#22493d",
             fg="white", font=("Segoe UI", 14)).place(relx=.5, rely=.35, anchor="center")
    pt = w.POINT()
    u.GetCursorPos(ctypes.byref(pt))
    def pump():
        for _ in range(10):
            root.update()
            time.sleep(.01)

    try:
        root.update()
        root.lift()
        pump()
        hwnd = u.GetAncestor(root.winfo_id(), 2)
        u.SetForegroundWindow(hwnd)
        root.focus_force()
        entry.focus_set()
        pump()
        if active()['pid'] != os.getpid():
            # Windows can decline a focus request from a background process.
            # Activate only our own verified topmost entry, with no modifiers held.
            center = w.POINT(root.winfo_width()//2, root.winfo_height()//2)
            assert u.GetAncestor(u.WindowFromPoint(center),2) == hwnd
            assert not any(u.GetAsyncKeyState(v)&0x8000 for v in [1,2,16,17,18,91,92])
            assert u.SetCursorPos(center.x,center.y)
            assert u.GetAncestor(u.WindowFromPoint(center),2) == hwnd
            u.mouse_event(2,0,0,0,0)
            u.mouse_event(4,0,0,0,0)
        for _ in range(12):
            pump()
            if active()['pid'] == os.getpid():
                break
        print("Test window visible:",root.winfo_viewable(),"foreground present:",bool(active()["hwnd"]),"focused:",root.focus_get() == entry)
        target = active()
        assert target["pid"] == os.getpid(), "Test window did not get focus"
        assert root.winfo_width() == target["width"] and root.winfo_height() == target["height"]
        img = capture()
        assert img["image"].startswith("data:image/jpeg;base64,/9j/") and img["target"] == target
        del img
        print("Primary display capture passed.")
        def perform(**action):
            assert active() == target
            assert operate({"target":target, "action":action, "stop":str(stop)})["ok"]
            pump()

        events = []
        entry.bind("<ButtonPress-1>", lambda event: events.append(1))
        perform(kind="click", x=500, y=500)
        assert events
        perform(kind="type", text="Kibi नमस्ते")
        assert entry.get() == "Kibi नमस्ते", repr(entry.get())
        perform(kind="key", key="ctrl+a")
        assert entry.selection_present()
        perform(kind="type", text="Focused")
        assert entry.get() == "Focused"
        print("Click, Unicode typing and Ctrl+A passed.")
        motions = []
        entry.bind('<B1-Motion>',lambda e:motions.append(e.x))
        perform(kind="drag", x=550, y=500, end={"x":490,"y":500})
        print('Presses:',len(events),'drag events:',len(motions))
        assert motions and not u.GetAsyncKeyState(1)&0x8000
        stop.touch()
        try:
            perform(kind="type",text="blocked")
        except ValueError as e:
            assert 'F8' in str(e)
        else:
            raise AssertionError("Stop should block input")
        assert entry.get() == "Focused"
        print("Drag and stop flag passed.")
    finally:
        if active()["pid"] == os.getpid():
            u.SetCursorPos(pt.x,pt.y)
        root.destroy()
