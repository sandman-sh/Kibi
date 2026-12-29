"""One invocation per local operation. No eval, arbitrary shortcuts, or command execution."""
import sys, os, io, json, time, base64, ctypes
from ctypes import wintypes as w
sys.stdin.reconfigure(encoding='utf-8')
sys.stdout.reconfigure(encoding='utf-8')
u = ctypes.windll.user32
try:
    u.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))
except AttributeError:
    u.SetProcessDPIAware()
u.GetForegroundWindow.restype = w.HWND
u.GetWindowTextW.argtypes = [w.HWND, w.LPWSTR, ctypes.c_int]
u.GetWindowThreadProcessId.argtypes = [w.HWND, ctypes.POINTER(w.DWORD)]
u.WindowFromPoint.argtypes = [w.POINT]
u.WindowFromPoint.restype = w.HWND
u.GetAncestor.argtypes = [w.HWND, w.UINT]
u.GetAncestor.restype = w.HWND

def active():
    hwnd = u.GetForegroundWindow()
    pid = w.DWORD()
    title = ctypes.create_unicode_buffer(512)
    u.GetWindowThreadProcessId(hwnd,ctypes.byref(pid))
    u.GetWindowTextW(hwnd,title,512)
    return {'hwnd':hwnd, 'pid':pid.value, 'title':title.value or 'Desktop',
            'width':u.GetSystemMetrics(0),'height':u.GetSystemMetrics(1)}

def capture():
    from PIL import ImageGrab
    target=active()
    image=ImageGrab.grab(all_screens=False)
    if active()!=target or image.size!=(target['width'],target['height']):
        raise ValueError('The window changed during capture. Try again.')
    image.thumbnail((1800,1200))
    out=io.BytesIO()
    image.convert('RGB').save(out,'JPEG',quality=89)
    return {'target':target,'image':'data:image/jpeg;base64,'+base64.b64encode(out.getvalue()).decode('ascii')}

def point(arg,t):
    return tuple(round((t[k]-1)*arg[n]/1000) for n,k in zip(('x','y'),('width','height')))

def type_unicode(text,check):
    class KEYBDINPUT(ctypes.Structure):
        _fields_=[('wVk',w.WORD),('wScan',w.WORD),('flags',w.DWORD),('time',w.DWORD),('extra',ctypes.c_size_t)]
    class DATA(ctypes.Union):
        _fields_=[('ki',KEYBDINPUT),('pad',ctypes.c_byte*(32 if ctypes.sizeof(ctypes.c_void_p)==8 else 24))]
    class INPUT(ctypes.Structure):
        _fields_=[('type',w.DWORD),('data',DATA)]
    units=text.encode('utf-16-le')
    for i in range(0,len(units),2):
        check()
        code=int.from_bytes(units[i:i+2],'little')
        pair=(INPUT*2)(*[INPUT(1,DATA(ki=KEYBDINPUT(0,code,flag,0,0))) for flag in (4,6)])
        if u.SendInput(2,ctypes.byref(pair),ctypes.sizeof(INPUT))!=2:
            raise ValueError('Windows blocked input to this window.')

def operate(req):
    import pyautogui as gui
    gui.PAUSE=0.02
    a=req['action']
    target=req['target']
    def check():
        if u.GetAsyncKeyState(0x77)&0x8000 or os.path.exists(req['stop']):
            raise ValueError('Stopped with F8.')
        cur=active()
        if any(cur[k]!=target[k] for k in ['hwnd','pid','width','height']):
            raise ValueError('Focus changed. Capture the intended window again.')
    check()
    if active()['title']!=target['title']:
        raise ValueError('Window title changed. Capture again.')
    if any(u.GetAsyncKeyState(k)&0x8000 for k in [16,17,18,91,92]):
        raise ValueError('Release the modifier keys and try again.')
    kind=a['kind']
    if kind in ['click','double','right','move','drag','scroll']:
        pos=point(a,target)
        def inside(p):
            win=u.WindowFromPoint(w.POINT(*p))
            if u.GetAncestor(win,2)!=target['hwnd']:
                raise ValueError('Choose a point inside the captured active window.')
        if kind!='move':inside(pos)
        gui.moveTo(*pos,duration=.24)
        check()
        if kind!='move':inside(pos)
        if kind=='drag':
            end=point(a['end'],target)
            inside(end)
            gui.mouseDown()
            try:
                for step in range(1,17):
                    check()
                    p=tuple(round(x+(y-x)*step/16) for x,y in zip(pos,end))
                    inside(p)
                    gui.moveTo(*p)
            finally:
                u.mouse_event(4,0,0,0,0)
        elif kind=='scroll':gui.scroll(a['amount'])
        elif kind!='move':
            gui.click(button='right' if kind=='right' else 'left')
            if kind=='double':
                time.sleep(.06)
                check()
                inside(pos)
                gui.click()
    elif kind=='type':
        type_unicode(a['text'],check)
    elif kind=='key':
        gui.hotkey(*a['key'].split('+'),interval=.035)
    else:raise ValueError('Unsupported operation.')
    return {'ok':True}

def document(path):
    if os.stat(path).st_size>18*1024*1024:
        raise ValueError('Choose a document under 18 MB.')
    if path.lower().endswith('.pdf'):
        import pymupdf
        with pymupdf.open(path) as doc:
            text=''
            for page in doc:
                text+=page.get_text()+'\n'
                if len(text)>30000:break
    else:
        with open(path,encoding='utf-8-sig') as f:text=f.read(30001)
    if not text.strip():raise ValueError('No selectable text. Try sharing a screenshot of the page.')
    return {'name':os.path.basename(path),'text':text[:30000],'shortened':len(text)>30000}

if __name__=='__main__':
    try:
        req=json.load(sys.stdin)
        result={'active':active,'capture':capture,'action':lambda:operate(req),'read':lambda:document(req['path'])}[req['op']]()
        print(json.dumps(result,ensure_ascii=True))
    except Exception as e:
        print(json.dumps({'error':str(e) or type(e).__name__}))
