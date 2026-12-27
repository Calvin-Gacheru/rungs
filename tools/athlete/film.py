import sys,base64,subprocess,time,os
from playwright.sync_api import sync_playwright
port=int(sys.argv[1]);ids=sys.argv[2].split(',');FPS=20
s=subprocess.Popen(['python3','-m','http.server',str(port)],cwd='/home/claude/3d',stdout=-3,stderr=-3);time.sleep(.7)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',e))
    g.goto(f'http://localhost:{port}/ink.html?w=480');g.wait_for_function("document.title=='ok'",timeout=90000)
    os.makedirs('film5',exist_ok=True)
    for id in ids:
      out=f'film5/{id}.mp4'
      if os.path.exists(out): continue
      n=max(8,round(g.evaluate('i=>len(i)',id)/1000*FPS));tmp=f'film5/_{id}.mp4'
      f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-i','-','-c:v','libx264','-preset','slow','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',tmp],stdin=-1)
      for k in range(n):
        j=base64.b64decode(g.evaluate('([i,t])=>shot(i,t)',[id,k/n]).split(',')[1]);f.stdin.write(j)
        if k==0: open(f'film5/{id}.jpg','wb').write(j)
      f.stdin.close();f.wait();os.rename(tmp,out);print(id,n,os.path.getsize(out)//1024,flush=True)
finally: s.kill()
