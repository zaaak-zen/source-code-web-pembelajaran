# Membuat sprite PNG iblis (karya asli). Jalankan: python3 tools/buat_iblis.py
import math
from PIL import Image, ImageDraw, ImageFilter, ImageChops
K,M,T,G="#12040a","#a3172c","#e0364a","#5c0a1c"
TU,EM,AP,ABU="#efe3c2","#ffd23f","#ff7a18","#3b2a3f"

def gambar(napas=0,ayun=0,buka=0,jatuh=0,sakit=False,nyala=0):
    im=Image.new("RGBA",(128,128)); d=ImageDraw.Draw(im)
    y=napas+jatuh
    def p(titik,warna,dy=y): d.polygon([(a,min(b+dy,123)) for a,b in titik],fill=warna,outline=K)
    for s in (1,-1):  # sayap, kaki, tanduk, lengan: dicerminkan
        X=lambda a:64+s*a
        p([(X(14),50),(X(38),16-nyala),(X(62),8),(X(56),34),(X(63),56),(X(50),50),(X(46),72),(X(36),60),(X(20),72)],G)
        d.line([(X(14),50+y),(X(38),16+y-nyala),(X(62),8+y)],fill=ABU,width=2)
        p([(X(5),82),(X(24),82),(X(26),102),(X(18),110),(X(26),120),(X(8),120),(X(10),108),(X(4),100)],M,jatuh//2)
        p([(X(7),116),(X(27),116),(X(31),123),(X(5),123)],ABU,0)
        a=ayun if s<0 else ayun//3
        p([(X(18),48),(X(34),46),(X(44),66-a),(X(34),72-a)],M)
        p([(X(34),62-a),(X(46),60-a),(X(52),84-a*2),(X(36),88-a*2)],T)
        p([(X(35),84-a*2),(X(53),82-a*2),(X(55),94-a*2),(X(36),96-a*2)],ABU)
        for i in range(3):
            c=38+i*6; p([(X(c),94-a*2),(X(c+4),94-a*2),(X(c+4),105-a*2)],TU)
        p([(X(20),40),(X(32),36),(X(40),48),(X(24),54)],ABU); p([(X(28),38),(X(40),24),(X(36),44)],TU)
    p([(42,44),(86,44),(82,66),(76,86),(52,86),(46,66)],M)
    for x in (46,66): p([(x,48),(x+16,48),(x+14,60),(x+3,61)],T)
    for i in range(3):
        for x in (54,65): p([(x,64+i*7),(x+9,64+i*7),(x+9,69+i*7),(x,69+i*7)],T)
    p([(48,82),(80,82),(78,92),(68,90),(64,104),(60,90),(50,92)],ABU); p([(59,83),(69,83),(64,91)],EM)
    for s in (1,-1):
        X=lambda a:64+s*a
        p([(X(8),24),(X(22),18),(X(28),2),(X(34),20),(X(26),30),(X(12),34)],TU)
        p([(X(12),30),(X(24),28),(X(13),40)],M)
    p([(50,26),(58,20),(70,20),(78,26),(76,42),(70,50+buka),(58,50+buka),(52,42)],M)
    for x in (54,66):
        d.polygon([(x,29+y),(x+8,31+y+(0 if x<64 else -2)),(x+7,34+y),(x+1,33+y)],fill="#fff" if sakit else EM)
    p([(55,39),(73,39),(70,46+buka),(58,46+buka)],K)
    for x in (56,61,66,69): d.polygon([(x,39+y),(x+3,39+y),(x+1,43+y)],fill=TU)
    d.ellipse([60,71+y-20,68,79+y-20],fill=AP if nyala%2 else EM,outline=K)
    if buka>6: d.ellipse([58,44+y,70,54+y],fill=AP); d.ellipse([61,46+y,67,51+y],fill=EM)
    if sakit: im=Image.composite(Image.new("RGBA",im.size,"#fff"),im,im.getchannel("A").point(lambda v:110 if v else 0))
    return im

def strip(nama,daftar):
    s=Image.new("RGBA",(128*len(daftar),128))
    for i,f in enumerate(daftar): s.paste(f,(128*i,0))
    s.save(f"public/sprite/iblis/{nama}.png")

strip("idle",[gambar(n,0,0,0,False,i) for i,n in enumerate([0,1,2,1])])
strip("serang",[gambar(0,a,b,0,False,i) for i,(a,b) in enumerate([(6,0),(14,2),(20,4),(-4,8),(-6,4),(0,0)])])
strip("serang2",[gambar(n,a,b,0,False,i) for i,(n,a,b) in enumerate([(2,0,3),(3,4,6),(-2,8,10),(-3,8,12),(0,4,8),(0,0,0)])])
strip("kena",[gambar(3,-4,5,0,True),gambar(5,-6,7),gambar(2,-2,2)])
mati=[gambar(0,-4,6,j,j<8) for j in (0,6,14,24,36,48)]
for i,f in enumerate(mati): f.putalpha(f.getchannel("A").point(lambda v:v*(6-i//2)//6))
strip("kalah",mati)
strip("lari",[gambar(n,0,0) for n in (0,2,0,2)])
