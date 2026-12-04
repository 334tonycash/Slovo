import numpy as np, scipy.io.wavfile as wf
SR=48000
def env(n,a,d):t=np.arange(n)/SR;return np.minimum(1,t/a)*np.exp(-t/d)
def reverb(x,mix=.18):
    y=x.copy()
    for dl,g in [(0.029,.5),(0.037,.45),(0.041,.4),(0.053,.35)]:
        k=int(dl*SR);b=np.zeros_like(x)
        for i in range(1,8):
            s=k*i
            if s<len(x):b[s:]+=x[:-s]*(g**i)
        y+=b*mix/2
    return y
def place(buf,sig,t):
    sig=sig.copy();r=int(.25*SR);sig[-r:]*=np.linspace(1,0,r)**2
    s=int(t*SR);m=min(len(sig),len(buf)-s);fr=int(.05*SR);sig[m-fr:m]*=np.linspace(1,0,fr);buf[s:s+m]+=sig[:m]
def fin(x,name,peak=.5):
    x=reverb(x);fade=int(.08*SR);x[-fade:]*=np.linspace(1,0,fade)
    seg=x[:int(.6*SR)];x=x/np.sqrt((seg**2).mean())*.13;x=x/max(1,np.max(np.abs(x))/.8);wf.write(name+'.wav',SR,(x*32767).astype(np.int16))
# 1) miękki dzwoneczek – dwie nuty w górę (G5 → D6), barwa dzwonka
def bell(f,dur=1.55):
    n=int(dur*SR);t=np.arange(n)/SR;s=np.zeros(n)
    for r,a,d in [(1,1,.9),(2.0,.35,.45),(2.76,.18,.28),(4.07,.08,.16),(5.4,.04,.1)]:
        s+=a*np.sin(2*np.pi*f*r*t+r)*env(n,.004,d)
    return s
b=np.zeros(int(1.75*SR));place(b,bell(783.99),0);place(b,bell(1174.66)*.85,.17);fin(b,'slovo_dzwonek')
# 2) marimba – trzy nuty (A5, C#6, E6)
def mar(f,dur=.85):
    n=int(dur*SR);t=np.arange(n)/SR
    return np.sin(2*np.pi*f*t)*env(n,.002,.22)+.25*np.sin(2*np.pi*f*4*t)*env(n,.001,.04)+.06*np.sin(2*np.pi*f*9.9*t)*env(n,.001,.015)
m=np.zeros(int(1.1*SR))
for i,f in enumerate([880,1108.73,1318.51]):place(m,mar(f)*(1-.08*i),i*.115)
fin(m,'slovo_marimba')
# 3) struna – dwa szarpnięcia (E5, A5), Karplus-Strong
def pluck(f,dur=1.2,seed=1):
    rng=np.random.default_rng(seed);N=int(SR/f);buf=rng.uniform(-1,1,N);buf=np.convolve(buf,[.5,.5],'same')
    n=int(dur*SR);out=np.zeros(n)
    for i in range(n):
        out[i]=buf[i%N];buf[i%N]=.996*.5*(buf[i%N]+buf[(i+1)%N])
    t=np.arange(n)/SR;body=np.sin(2*np.pi*220*t)*np.exp(-t/.08)*.15
    y=(out+body*np.abs(out).max())*np.minimum(1,t/.002)
    return np.convolve(y,np.ones(3)/3,'same')
p=np.zeros(int(1.6*SR));place(p,pluck(659.25,seed=3),0);place(p,pluck(880,seed=7)*.9,.16);fin(p,'slovo_struna')
