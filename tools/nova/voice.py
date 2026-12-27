# Голос Новы: script.json -> voice.wav + timing.json
# Pocket TTS говорит (живые интонации), Kokoro даёт время каждого звука, Whisper проверяет слова.
import os,re,sys,json,glob,hashlib,numpy as np,soundfile as sf,librosa,onnx,parselmouth,sherpa_onnx as so
from onnx import helper,TensorProto
from concurrent.futures import ThreadPoolExecutor
SR=24000; TAKES=int(os.environ.get('TAKES',8))
if not os.path.exists('models/k2.onnx'):
    m=onnx.load('models/kokoro.onnx');g=m.graph;out='/encoder/Clip_output_0'
    g.node.append(helper.make_node('Cast',[out],['duration'],to=TensorProto.INT64))
    g.output.append(helper.make_tensor_value_info('duration',TensorProto.INT64,None));onnx.save(m,'models/k2.onnx')
from kokoro_onnx import Kokoro
K=Kokoro('models/k2.onnx','models/voices.bin')
REF="Oh my gosh, you will not believe what happened today! So, I was walking home, right? And this tiny little dog just... sat on my foot. Honestly? It was the best part of my whole week."
# ведущие: голос Kokoro для образца, границы высоты голоса
WHO=dict(nova=('af_heart',110,500),leo=(os.environ.get('LEO','am_puck'),65,330))
REFS={}
for n,(v,_,_) in WHO.items():
    f='models/ref.wav' if n=='nova' else f'models/ref_{v}.wav'
    if not os.path.exists(f):
        a,sr=K.create(REF,voice=v,speed=1.05);sf.write(f,a,sr)
    REFS[n]=sf.read(f,dtype='float32')
def engines():
    d=glob.glob('models/sherpa-onnx-pocket*/')[0];w=glob.glob('models/sherpa-onnx-whisper*/')[0]
    c=so.OfflineTtsConfig();p=c.model.pocket;c.model.num_threads=1
    for a,b in dict(lm_flow='lm_flow.int8.onnx',lm_main='lm_main.int8.onnx',encoder='encoder.onnx',decoder='decoder.int8.onnx',text_conditioner='text_conditioner.onnx',vocab_json='vocab.json',token_scores_json='token_scores.json').items():setattr(p,a,d+b)
    f=lambda n:glob.glob(w+n)[0]
    return so.OfflineTts(c),so.OfflineRecognizer.from_whisper(encoder=f('*encoder.int8.onnx'),decoder=f('*decoder.int8.onnx'),tokens=f('*tokens.txt'),num_threads=1)
ones='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
tens='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def num(n):
    if n<20:return ones[n]
    if n<100:return tens[n//10]+(' '+ones[n%10] if n%10 else '')
    if n<1000:return ones[n//100]+' hundred'+(' '+num(n%100) if n%100 else '')
    return num(n//1000)+' thousand'+(' '+num(n%1000) if n%1000 else '')
def norm(x):
    x=re.sub(r'\(.*?\)|\[.*?\]','',x.lower());x=re.sub(r'\d+',lambda m:num(int(m[0])),x.replace(',','') if re.search(r'\d,\d',x) else x)
    return [w for w in re.sub(r"[^a-z ]",'',x.replace('-',' ').replace("okay","ok")).split() if w!='and']
def trim(x):
    e=librosa.feature.rms(y=x,frame_length=480,hop_length=240)[0];i=np.where(e>e.max()*.03)[0];return x[max(0,i[0]*240-480):i[-1]*240+1400]
def take(args):
    txt,seed,E,who=args;ref,rsr=REFS[who];_,lo,hi=WHO[who];tts,asr=E
    g=so.GenerationConfig();g.reference_audio=ref;g.reference_sample_rate=rsr;g.num_steps=8;g.extra={'seed':str(seed),'temperature':'0.75','max_reference_audio_len':'12'}
    x=trim(np.array(tts.generate(txt,g).samples,dtype=np.float32))
    z=asr.create_stream();z.accept_waveform(SR,np.concatenate([x,np.zeros(SR//2,np.float32)]));asr.decode_stream(z);said=norm(z.result.text);want=norm(txt)
    import difflib;ok=difflib.SequenceMatcher(None,said,want).ratio()
    f=parselmouth.Sound(x.astype(float),SR).to_pitch(pitch_floor=lo,pitch_ceiling=hi).selected_array['frequency'];f=f[f>0]
    return ok,float((12*np.log2(f/np.median(f))).std()),x,' '.join(said),float(np.median(f))
def align(a,b):   # DTW: время в a -> время в b
    M=lambda x:(lambda m:(m-m.mean(1,keepdims=True))/m.std(1,keepdims=True))(librosa.feature.mfcc(y=x,sr=SR,n_mfcc=14,hop_length=240,n_fft=1024)[1:])
    _,w=librosa.sequence.dtw(M(a),M(b),step_sizes_sigma=np.array([[1,1],[1,2],[2,1],[1,3],[3,1]]),metric='cosine');w=w[::-1]*.01
    u,i=np.unique(w[:,0],return_index=True);return lambda t:float(np.interp(t,u,w[i,1]))
if __name__=='__main__':
    L=json.load(open(sys.argv[1] if len(sys.argv)>1 else 'script.json'));N=os.cpu_count() or 2;Es=[engines() for _ in range(min(4,N))]
    os.makedirs('takes',exist_ok=True);au=[np.zeros(int(.45*SR),np.float32)];T=.45;ph=[];lines=[]
    for li,l in enumerate(L):
        txt=l['text'].replace('|','');who=l.get('who','nova');key='takes/'+hashlib.md5((txt if who=='nova' else WHO[who][0]+txt).encode()).hexdigest()[:10]+'.wav'
        if not os.path.exists(key):          # удачный дубль запоминается
            R=[]
            for rnd in range(3):
                with ThreadPoolExecutor(len(Es)) as ex:
                    js=[[(txt,s,Es[e],who) for s in range(rnd*TAKES+e,(rnd+1)*TAKES,len(Es))] for e in range(len(Es))]
                    for r in ex.map(lambda j:[take(q) for q in j],js):R+=r
                if any(r[0]>=.999 for r in R):break
            mf=np.median([r[4] for r in R]);best=max(R,key=lambda r:(round(r[0],2),min(r[1],4.5)-.5*abs(12*np.log2(r[4]/mf))))
            print(f'{li}: слова {best[0]:.2f}, интонация {best[1]:.1f} | {best[3]}',flush=True);sf.write(key,best[2],SR)
        x,_=sf.read(key,dtype='float32');x=x/np.sqrt((x[abs(x)>.02]**2).mean())*.12
        k,_,tm=K.create_timed(txt,WHO[who][0],speed=1.0);k=np.asarray(k,dtype=np.float32);f=align(k,x)
        p=[[q.phoneme,round(f(q.start)+T,3),round(f(q.end)+T,3)] for q in tm];ph+=[q+[who] for q in p]
        W=[];cur=None                       # слова = группы звуков между пробелами
        for q in p:
            if q[0]==' ':cur=None
            elif q[0].isalpha() or q[0] in 'ˈˌ':
                if cur is None:cur=[q[1],q[2]];W.append(cur)
                cur[1]=q[2]
        tw=txt.split();D=len(x)/SR
        if len(W)!=len(tw):print('  слов',len(tw),'групп',len(W));W=[W[min(len(W)-1,round(i*len(W)/len(tw)))] for i in range(len(tw))]
        lines.append({**l,'who':who,'text':txt,'marked':l['text'],'start':T,'end':T+D,'words':[[w,*map(lambda v:round(v,3),t)] for w,t in zip(tw,W)]})
        gap=l.get('gap',.28);au+=[x,np.zeros(int(gap*SR),np.float32)];T+=D+gap
    au.append(np.zeros(int(.8*SR),np.float32));x=np.concatenate(au)
    x=np.tanh(x*1.2)/1.2;x=x/abs(x).max()*.85;sf.write('voice.wav',x,SR);n=int(np.ceil(len(x)/SR*30));h=SR//30
    e=np.array([np.sqrt((x[i*h:(i+1)*h]**2).mean()+1e-12) for i in range(n)]);e=np.clip(e/np.percentile(e,93),0,1.2)
    json.dump(dict(dur=len(x)/SR,ph=ph,lines=lines,en=[round(float(v),3) for v in e]),open('timing.json','w'),ensure_ascii=False)
    for l in lines:print(round(l['start'],2),round(l['end'],2),l['text'])
    print('длина',round(len(x)/SR,2))
