"""Move the pointer across the actual overlay without sending any clicks."""
import sys
import time
import ctypes
from ctypes import wintypes as w

u=ctypes.windll.user32
u.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
u.GetWindowRect.argtypes=[w.HWND,ctypes.POINTER(w.RECT)]
u.WindowFromPoint.argtypes=[w.POINT]
u.WindowFromPoint.restype=w.HWND
u.GetAncestor.argtypes=[w.HWND,w.UINT]
u.GetAncestor.restype=w.HWND
window=int(sys.argv[1])
box=w.RECT()
assert u.GetWindowRect(window,ctypes.byref(box))
pt=w.POINT()
u.GetCursorPos(ctypes.byref(pt))

def hit(x,y):
    u.SetCursorPos(x-2,y)
    time.sleep(.10)
    u.SetCursorPos(x,y)
    time.sleep(.35)
    current=w.POINT()
    u.GetCursorPos(ctypes.byref(current))
    print("at",x,y,"actual",current.x,current.y,"WS_EX_TRANSPARENT",bool(u.GetWindowLongW(window,-20)&32),"result",u.GetAncestor(u.WindowFromPoint(w.POINT(x,y)),2),"expected",window,file=sys.stderr)
    return u.GetAncestor(u.WindowFromPoint(w.POINT(x,y)),2)==window

try:
    center=hit((box.left+box.right)//2,(box.top+box.bottom)//2)
    corner=hit(box.left+5,box.top+6)
    print("Native pointer hit on pet:",center,"hit on transparent corner:",corner)
    assert center and not corner,(center,corner,u.IsWindowVisible(window),box.left,box.top)
finally:
    u.SetCursorPos(pt.x,pt.y)
