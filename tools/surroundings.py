from maharashtra import *
for name,corners in json.loads((OUT/'detail-bounds.json').read_text()).items():
    x,y=project(corners[0],12)
    right,bottom=project(corners[2],12)
    x-=1.25;y-=1.25;right+=1.25;bottom+=1.25
    a,b,c,d=math.floor(x),math.floor(y),math.ceil(right)-1,math.ceil(bottom)-1
    assert a>=2880 and b>=1832 and c<=2890 and d<=1840
    img=mosaic('sat',12,a,b,c,d)
    img.crop(tuple(round(k*256) for k in (x-a,y-b,right-a,bottom-b))).save(OUT/(name+'-wide.webp'),quality=85)
    terrain(name+'-wide',12,x,y,right,bottom)
