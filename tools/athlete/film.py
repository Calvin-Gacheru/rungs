import sys,base64,subprocess,time,os
from playwright.sync_api import sync_playwright
port=int(sys.argv[1]);ids=sys.argv[2].split(',');FPS=20
s=subprocess.Popen(['python3','-m','http.server',str(port)],cwd='/home/claude/3d',stdout=-3,stderr=-3);time.sleep(.7)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',e))
    g.goto(f'http://localhost:{port}/ink.html?w=480');g.wait_for_function("document.title=='ok'",timeout=90000)
    os.makedirs('film4/dark',exist_ok=True);enc=lambda out:subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate',str(FPS),'-i','-','-c:v','libx264','-preset','slow','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=-1)
    for id in ids:
      if os.path.exists(f'film4/dark/{id}.mp4'): continue
      n=max(8,round(g.evaluate('i=>len(i)',id)/1000*FPS));D=['film4/','film4/dark/'];fs=[enc(d+'_'+id+'.mp4') for d in D]
      for k in range(n):
        for d,f,u in zip(D,fs,g.evaluate('([i,t])=>shot(i,t)',[id,k/n])):
          j=base64.b64decode(u.split(',')[1]);f.stdin.write(j)
          if k==0: open(d+id+'.jpg','wb').write(j)
      for d,f in zip(D,fs): f.stdin.close();f.wait();os.rename(d+'_'+id+'.mp4',d+id+'.mp4')
      print(id,n,[os.path.getsize(d+id+'.mp4')//1024 for d in D],flush=True)
finally: s.kill()
