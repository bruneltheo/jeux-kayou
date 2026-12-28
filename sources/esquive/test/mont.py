from PIL import Image
n=['salon','prets','pousse','animaux','rex','b1','b2','b3','b4','options','entre','fin']
for k in range(0,12,4):
    im=Image.new('RGB',(1600,900))
    for i,x in enumerate(n[k:k+4]): im.paste(Image.open('test/%s.png'%x).convert('RGB').resize((800,450)),(i%2*800,i//2*450))
    im.save('test/p%d.png'%(k//4))
