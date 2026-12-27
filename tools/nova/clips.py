# Вырезает куски съёмки под планы сценария: whatif/<имя>.clips.json -> clips/<план>/%04d.jpg (1080x1180)
# {"план": {"src": файл, "ss": с какой секунды, "speed": ускорение, "x": 0..1 откуда резать по ширине, "vf": доп. фильтр}}
import json,sys,subprocess,os,shutil
from concurrent.futures import ThreadPoolExecutor
spec=json.load(open(sys.argv[1]));src=sys.argv[2];T=json.load(open('timing.json'));SH=[]
for l in T['lines']:
    SH.append([l['start']-.12,l['shot']])
    for q in l.get('cues',[]):
        w=[w for w in l['words'] if ''.join(ch for ch in w[0] if ch.isalnum() or ch in "_'")==q['on']]
        if q.get('shot') and w:SH.append([w[0][1]-.05,q['shot']])
D={}
for i,(t,n) in enumerate(SH):
    if n in spec:D[n]=D.get(n,0)+(SH[i+1][0] if i+1<len(SH) else T['dur'])-t
shutil.rmtree('clips',ignore_errors=True)
def cut(n):
    s=spec[n];os.makedirs('clips/'+n);sp=s.get('speed',1);d=D[n]+.5
    vf=f"setpts=(PTS-STARTPTS)/{sp},{'fps=30' if sp>=.6 else 'minterpolate=fps=30'},crop=trunc(ih*1080/1180/2)*2:ih:(iw-ow)*{s.get('x',.5)}:0"+(','+s['vf'].replace('DUR',f'{D[n]:.2f}') if s.get('vf') else '')+",scale=1080:1180:flags=lanczos"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(s['ss']),'-t',str(d*sp+.2),'-i',os.path.join(src,s['src']),'-vf',vf,'-frames:v',str(int(d*30)),'-an','-q:v','2',f'clips/{n}/%04d.jpg'],check=True)
    return n,round(D[n],2),len(os.listdir('clips/'+n))
with ThreadPoolExecutor(4) as ex:print(*ex.map(cut,[n for n in D]),sep='\n')
json.dump(D,open('clips/clips.json','w'))
