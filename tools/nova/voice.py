import onnx,os,json,numpy as np,soundfile as sf
from onnx import helper,TensorProto
if not os.path.exists('models/k2.onnx'):
    m=onnx.load('models/kokoro.onnx'); g=m.graph
    out='/encoder/Clip_output_0'
    et=next((v.type.tensor_type.elem_type for v in g.value_info if v.name==out),TensorProto.FLOAT)
    g.node.append(helper.make_node('Cast',[out],['duration'],to=TensorProto.INT64))
    g.output.append(helper.make_tensor_value_info('duration',TensorProto.INT64,None))
    onnx.save(m,'models/k2.onnx')
from kokoro_onnx import Kokoro
k=Kokoro('models/k2.onnx','models/voices.bin'); print(k.has_timings)
L=[("Hi! I'm Nova, and I was drawn entirely with code.",1.0,.45),
("Wait, my lips actually match my voice? Wow!",1.0,.4),
("I was so nervous about my first video.",.92,.4),
("But you stayed till the end! Thank you!",1.0,.9)]
sr=24000; au=[np.zeros(int(.5*sr),np.float32)]; T=.5; ph=[]; lines=[]
for txt,sp,gap in L:
    a,_,tm=k.create_timed(txt,'af_heart',speed=sp)
    ph+=[[p.phoneme,round(p.start+T,3),round(p.end+T,3)] for p in tm]
    lines.append(dict(text=txt,start=T,end=T+len(a)/sr,ph=''.join(p.phoneme for p in tm)))
    au+=[a,np.zeros(int(gap*sr),np.float32)]; T+=len(a)/sr+gap
x=np.concatenate(au); x=x/abs(x).max()*.85; sf.write('voice.wav',x,sr)
json.dump(dict(dur=len(x)/sr,ph=ph,lines=lines),open('timing.json','w'),ensure_ascii=False)
for l in lines: print(l)
print(len(x)/sr); print([p for p in ph][:30])
