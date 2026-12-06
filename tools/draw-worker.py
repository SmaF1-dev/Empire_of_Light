"""Original pixel-art character animation, each frame drawn on a transparent 48x68 canvas."""
from PIL import Image, ImageDraw
from pathlib import Path
W,H=48,68
ink='#1b1721'; boot='#4d3027'; boot_light='#79513b'; shadow='#243d48'; teal='#23616b'; teal_light='#42868a'; teal_hi='#77a1a0'
shirt='#e1cbb0'; shirt_shadow='#ad9f89'; cream='#fae4c3'; skin='#edb183'; skin_dark='#bd7452'; skin_light='#ffd4a4'
hair_dark='#83301d'; hair='#c84c20'; hair_light='#f27b32'; hair_hi='#ffa757'
def frame(kind,phase=0):
    im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im)
    def poly(points,color,outline=ink): d.polygon(points,fill=color,outline=outline)
    def line(points,color,width=1): d.line(points,fill=color,width=width)
    def px(x,y,color):d.point((x,y),fill=color)
    def rect(box,color):d.rectangle(box,fill=color)
    # Moving legs, with four contact and passing poses; feet remain on the ground.
    gait=[(-8,0,7,-3),(-5,-4,5,0),(0,-8,0,0),(5,-4,-5,0),(8,-3,-7,0),(4,0,-4,-5),(0,0,0,-8),(-5,0,5,-4)]
    if kind=='walk': near,ny,far,fy=gait[phase%8]; bob=1 if phase%4 in (1,3) else 0
    elif kind=='climb':near,ny,far,fy=[(-4,-7,4,0),(-2,-3,4,-3),(4,0,-4,-7),(4,-3,-2,-3)][phase%4];bob=1
    else: near,ny,far,fy=0,0,3,-1;bob=0
    def leg(start,dx,dy,back):
        x,y=start; kx=x+int(dx*.55)+(1 if dy<-4 else 0); ky=48+int(dy*.35); ax=x+dx; ay=60+dy
        poly([(x-3,y),(x+4,y),(kx+4,ky),(ax+3,ay),(ax-3,ay),(kx-3,ky)],shadow if back else teal)
        line([(x-1,y+2),(kx-1,ky),(ax-1,ay-2)],teal if back else teal_light,2)
        poly([(ax-3,ay-1),(ax+3,ay-1),(ax+3,ay+1),(ax+7,ay+2),(ax+7,ay+5),(ax-4,ay+5),(ax-4,ay+1)],boot)
        line([(ax-2,ay+1),(ax+2,ay+1),(ax+5,ay+3)],boot_light,1)
        line([(ax-3,ay+5),(ax+6,ay+5)],ink)
    leg((25,40+bob),far,fy,True)
    # rear arm swings in the opposite direction
    a = -near//2 if kind=='walk' else (3 if kind=='climb' else 0)
    poly([(25,27+bob),(30,27+bob),(30+a,36+bob),(28+a,41+bob),(24+a,39+bob),(25+a,35+bob)],skin_dark)
    # torso, shirt and overalls
    poly([(16,23+bob),(23,21+bob),(30,25+bob),(31,36+bob),(29,43+bob),(16,43+bob),(13,35+bob),(13,28+bob)],shirt_shadow)
    poly([(16,23+bob),(23,22+bob),(29,26+bob),(28,32+bob),(16,33+bob),(13,29+bob)],shirt)
    line([(17,24+bob),(22,24+bob),(26,27+bob)],cream,2)
    poly([(17,25+bob),(20,25+bob),(22,31+bob),(27,29+bob),(28,25+bob),(30,27+bob),(29,42+bob),(26,45+bob),(17,44+bob),(15,37+bob),(16,32+bob)],teal)
    line([(18,32+bob),(18,39+bob),(22,40+bob)],teal_light,2)
    rect((23,32+bob,27,36+bob),shadow);line([(23,32+bob),(27,32+bob),(27,35+bob)],teal_hi)
    px(20,30+bob,'#d5ae6d');px(28,29+bob,'#d5ae6d')
    line([(17,39+bob),(29,39+bob)],boot_light,2);rect((23,39+bob,25,40+bob),'#d2a05e')
    leg((20,42+bob),near,ny,False)
    # near forearm: swing during walking, reach while working or climbing
    shoulder=(16,27+bob)
    if kind=='walk': elbow=(15-near//2,34+bob); hand=(17-near,40+bob)
    elif kind=='work': elbow=(18,34);hand=(32+(phase%2)*3,28+(phase%2)*3)
    elif kind=='climb': elbow=(20,29);hand=(31,15+(phase%2)*8)
    else: elbow=(14,34);hand=(18,40)
    poly([(shoulder[0]-3,shoulder[1]),(shoulder[0]+3,shoulder[1]-1),(elbow[0]+3,elbow[1]),(elbow[0]-2,elbow[1]+2)],shirt)
    line([(shoulder[0]-1,shoulder[1]+1),(elbow[0]-1,elbow[1])],cream,2)
    hx,hy=hand; ex,ey=elbow
    poly([(ex-2,ey),(ex+2,ey-1),(hx+2,hy-2),(hx+3,hy+1),(hx,hy+3),(ex-3,ey+2)],skin)
    line([(ex,ey),(hx,hy)],skin_light,1)
    if kind=='work':
        # small tool, angled with the wrist
        line([(hx+1,hy),(hx+7,hy-4)],ink,3);line([(hx+2,hy-1),(hx+7,hy-4)],'#c9cfcb',1);px(hx+7,hy-4,'#ffe7af')
    # neck
    poly([(21,19+bob),(26,18+bob),(27,23+bob),(23,26+bob),(20,23+bob)],skin_dark)
    # bun and swept hair
    poly([(12,9+bob),(8,7+bob),(5,10+bob),(4,15+bob),(7,19+bob),(12,19+bob),(15,16+bob),(15,11+bob)],hair_dark)
    poly([(7,9+bob),(10,9+bob),(12,12+bob),(10,17+bob),(6,16+bob),(6,12+bob)],hair)
    line([(7,11+bob),(9,10+bob),(10,12+bob)],hair_light,1)
    poly([(13,8+bob),(18,4+bob),(25,3+bob),(32,6+bob),(35,11+bob),(33,17+bob),(28,21+bob),(18,22+bob),(12,16+bob)],hair_dark)
    poly([(14,8+bob),(20,5+bob),(27,5+bob),(32,8+bob),(33,12+bob),(29,14+bob),(26,12+bob),(23,18+bob),(17,19+bob),(13,15+bob)],hair)
    line([(16,9+bob),(21,6+bob),(27,6+bob),(30,8+bob)],hair_light,2)
    line([(15,11+bob),(14,15+bob),(17,17+bob)],hair_light,1)
    # side profile
    poly([(22,13+bob),(26,10+bob),(31,12+bob),(32,17+bob),(35,18+bob),(35,20+bob),(32,21+bob),(31,24+bob),(26,26+bob),(21,23+bob),(18,19+bob),(19,15+bob)],skin)
    poly([(21,13+bob),(25,10+bob),(27,9+bob),(29,15+bob),(26,16+bob),(24,19+bob),(21,17+bob),(19,20+bob),(17,16+bob)],hair)
    line([(22,12+bob),(25,10+bob),(26,12+bob)],hair_light,1)
    line([(29,13+bob),(31,16+bob),(31,19+bob),(33,19+bob)],skin_light,1)
    rect((29,15+bob,31,15+bob),hair_dark)
    if kind=='idle' and phase==1:line([(29,17+bob),(31,17+bob)],ink)
    else:rect((29,16+bob,30,18+bob),ink);px(29,16+bob,'#fff3d4')
    line([(30,22+bob),(32,22+bob)],skin_dark)
    poly([(19,17+bob),(21,17+bob),(22,19+bob),(20,21+bob),(18,19+bob)],skin)
    px(20,20+bob,'#a45c44')
    return im
frames=[frame('idle',0),frame('idle',1)]+[frame('walk',i) for i in range(8)]+[frame('climb',i) for i in range(4)]+[frame('work',i) for i in range(2)]
sheet=Image.new('RGBA',(W*len(frames),H))
for i,f in enumerate(frames):sheet.paste(f,(i*W,0))
out=Path(__file__).resolve().parents[1]/'assets'
sheet.save(out/'worker-sheet.png')
frames[0].save(out/'worker.png')
preview=Image.new('RGB',(W*8,H*2),'#1a2737')
for i,f in enumerate(frames):preview.paste(f,((i%8)*W,(i//8)*H),f)
preview.resize((W*8*3,H*2*3),Image.Resampling.NEAREST).save('/tmp/svet-worker-preview.png')
