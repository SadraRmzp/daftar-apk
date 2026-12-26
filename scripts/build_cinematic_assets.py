#!/usr/bin/env python3
"""Build deterministic 3K PBR textures used by the cinematic city materials.

These maps are actual albedo, tangent-space normal and roughness assets. They
are generated during CI, packed offline in the APK, and loaded by the scene.
"""
from __future__ import annotations

from pathlib import Path
import math
import numpy as np
from PIL import Image

SIZE = 3072
OUT = Path("www/assets/pbr")
MATERIALS = {
    "sandstone": ((177,132,91),(222,188,143),"stone",.89),
    "limestone": ((193,169,132),(235,219,184),"stone",.86),
    "plaster": ((188,154,119),(229,205,166),"plaster",.94),
    "oak": ((91,56,35),(151,105,68),"wood",.84),
    "walnut": ((55,37,28),(119,77,49),"wood",.82),
    "woven": ((105,75,58),(192,151,103),"woven",.93),
    "silk": ((57,82,105),(188,157,111),"silk",.48),
    "leather": ((78,49,33),(153,101,61),"leather",.90),
    "bronze": ((113,77,42),(211,165,86),"metal",.36),
    "copper": ((127,75,47),(196,132,78),"metal",.32),
    "ceramic": ((24,91,100),(93,164,157),"ceramic",.28),
    "skin": ((154,103,78),(213,158,125),"skin",.73),
    "carpet": ((105,39,49),(220,178,107),"carpet",.96),
    "terracotta": ((139,66,45),(205,126,78),"clay",.68),
}

def periodic_detail(x: np.ndarray, y: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    out=np.zeros((SIZE,SIZE),dtype=np.float32)
    for freq,amp in ((1,.10),(2,.075),(4,.055),(8,.04),(16,.03),(32,.022),(64,.014)):
        px,py=rng.uniform(0,2*math.pi,2)
        out+=amp*np.sin(2*math.pi*freq*x+px)*np.cos(2*math.pi*(freq+1)*y+py)
    return out

def make_maps(name, spec, seed):
    base,accent,style,base_rough=spec
    rng=np.random.default_rng(seed)
    u=np.linspace(0,1,SIZE,endpoint=False,dtype=np.float32)
    x,y=u[None,:],u[:,None]
    grain=rng.standard_normal((SIZE,SIZE),dtype=np.float32)
    detail=periodic_detail(x,y,rng)
    height=.5+detail*.75+grain*.018
    pattern=np.zeros((SIZE,SIZE),dtype=np.float32)

    if style=="stone":
        rows=np.abs(np.sin(2*math.pi*5*y))
        joints=np.abs(np.sin(2*math.pi*3*x+.32*np.sin(2*math.pi*5*y)))
        pattern=np.exp(-rows*90)*.75+np.exp(-joints*75)*.28
        height+=pattern*-.12
    elif style=="plaster":
        pattern=np.sin(2*math.pi*(17*x+3*y))*np.sin(2*math.pi*(11*y-2*x))*.12
        height+=pattern
    elif style=="wood":
        warp=.012*np.sin(2*math.pi*3*y)+.006*np.sin(2*math.pi*7*y)
        lines=np.sin(2*math.pi*(26*y+warp+.002*np.sin(2*math.pi*4*x)))
        knots=np.sin(2*math.pi*3*x)*np.exp(-((y-.29)**2)*950)
        pattern=lines*.14+knots*.18
        height+=pattern
    elif style in ("woven","silk"):
        weave=np.sin(2*math.pi*96*x)*np.sin(2*math.pi*96*y)
        threads=.045*(np.sin(2*math.pi*96*x)+np.sin(2*math.pi*96*y))
        pattern=weave*(.12 if style=="woven" else .055)+threads
        height+=pattern
    elif style=="leather":
        pores=np.sin(2*math.pi*57*x+.5*np.sin(2*math.pi*13*y))*np.sin(2*math.pi*61*y)
        pattern=pores*.055+grain*.018
        height+=pattern
    elif style=="metal":
        hammer=np.sin(2*math.pi*72*x+.7*np.sin(2*math.pi*41*y))*np.cos(2*math.pi*69*y)
        patina=np.sin(2*math.pi*7*x)*np.sin(2*math.pi*9*y)
        pattern=hammer*.055+patina*.08
        height+=pattern
    elif style=="ceramic":
        grout=np.exp(-np.abs(np.sin(2*math.pi*8*x))*100)+np.exp(-np.abs(np.sin(2*math.pi*8*y))*100)
        motif=np.cos(2*math.pi*8*x)*np.cos(2*math.pi*8*y)
        pattern=-grout*.16+motif*.06
        height+=pattern
    elif style=="skin":
        pore=np.sin(2*math.pi*125*x+1.4*np.sin(2*math.pi*19*y))*np.cos(2*math.pi*119*y)
        blush=np.exp(-((x-.52)**2+(y-.47)**2)*36)*.12
        pattern=pore*.025+blush
        height+=pattern
    elif style=="carpet":
        diamond=np.abs(np.sin(2*math.pi*12*x)*np.sin(2*math.pi*12*y))
        border=(np.minimum(np.minimum(x,1-x),np.minimum(y,1-y))<.055).astype(np.float32)
        pattern=diamond*.13+border*.22
        height+=pattern
    elif style=="clay":
        rings=np.sin(2*math.pi*(19*y+.008*np.sin(2*math.pi*3*x)))
        pattern=rings*.08+grain*.015
        height+=pattern

    broad=detail*.30+grain*.021+pattern*.60
    albedo=np.empty((SIZE,SIZE,3),dtype=np.uint8)
    for channel in range(3):
        variation=1.0+broad+((accent[channel]-base[channel])/255.0)*pattern*.30
        pixels=base[channel]*variation+(accent[channel]-base[channel])*np.maximum(pattern,0)*.24
        albedo[...,channel]=np.clip(pixels,0,255).astype(np.uint8)

    dy,dx=np.gradient(height)
    strength=7.5 if style in ("woven","carpet","stone","wood") else 5.0
    nx,ny=-dx*strength,-dy*strength
    length=np.sqrt(nx*nx+ny*ny+1.0)
    normal=np.empty((SIZE,SIZE,3),dtype=np.uint8)
    normal[...,0]=np.clip((nx/length*.5+.5)*255,0,255).astype(np.uint8)
    normal[...,1]=np.clip((ny/length*.5+.5)*255,0,255).astype(np.uint8)
    normal[...,2]=np.clip((1/length*.5+.5)*255,0,255).astype(np.uint8)
    rough=np.clip(base_rough*255+grain*15+pattern*22,8,250).astype(np.uint8)

    OUT.mkdir(parents=True,exist_ok=True)
    maps={
        "albedo":Image.fromarray(albedo),
        "normal":Image.fromarray(normal),
        "roughness":Image.fromarray(rough),
    }
    paths=[]
    for kind,image in maps.items():
        path=OUT/f"{name}_{kind}.jpg"
        image.save(path,format="JPEG",quality=89 if kind!="normal" else 92,
                   subsampling=0,optimize=False,progressive=False)
        paths.append(path)
        image.close()
    del grain,detail,height,pattern,broad,albedo,normal,rough,dx,dy,nx,ny,length
    return paths

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    for path in OUT.glob("*.jpg"):
        path.unlink()
    files=[]
    for i,(name,spec) in enumerate(MATERIALS.items(),start=1):
        made=make_maps(name,spec,0xD4A700+i*7919)
        files.extend(made)
        print(f"{name}: {sum(p.stat().st_size for p in made)/1_000_000:.2f} MB")
    total=sum(p.stat().st_size for p in files)
    mib=total/(1024*1024)
    if len(files)!=len(MATERIALS)*3:
        raise SystemExit("PBR asset set is incomplete")
    if total<55_000_000:
        raise SystemExit(f"Real PBR assets are below 55 MB: {mib:.1f} MiB")
    if total>185_000_000:
        raise SystemExit(f"PBR set is too large: {mib:.1f} MiB")
    for path in files:
        with Image.open(path) as image:
            if image.size!=(SIZE,SIZE):
                raise SystemExit(f"Unexpected texture dimensions: {path} {image.size}")
    print(f"PBR verified: {len(files)} maps, {mib:.1f} MiB, {SIZE}x{SIZE}")

if __name__=="__main__":
    main()
