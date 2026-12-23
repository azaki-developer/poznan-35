from net import *
R={
 'A dorm>bus':[(1262,641),(1212,664),(1187,628)],
 'B zby>bus':[(1322,640),(1262,641),(1212,664),(1187,628)],
 'C corner>dorm':[(1238,771),(1207,672),(1212,664),(1262,641)],
 'D tramE>corner':[(1397,790),(1399,761),(1399,771),(1368,773),(1300,768),(1238,771)],
 'E corner>tramW':[(1238,771),(1300,764),(1345,757),(1377,765),(1378,790)],
 'F tramE>tunnel>slab':[(1397,790),(1400,757),(1423,758),(1464,760),(1475,755),(1484,743),(1519,700)],
 'G busS>tunnelS':[(1390,812),(1409,815),(1418,822),(1421,826),(1465,822),(1484,830),(1500,850)],
 'H tramE>southramp':[(1397,800),(1396,827),(1412,835),(1420,900)],
 'I tramW>southwest':[(1378,800),(1372,830),(1352,860)],
 'J tunnelEast N>S':[(1475,755),(1469,769),(1470,814),(1484,830)],
}
if __name__=='__main__':
    from PIL import Image,ImageDraw
    import colorsys
    im=Image.open(sys.argv[1]).convert('RGB');r=ImageDraw.Draw(im);b=(1130,450);K=3
    for n,(k,p) in enumerate(R.items()):
        try: q,kk=route(*p)
        except Exception as e: print(k,'ERR',e);continue
        c=tuple(int(255*v) for v in colorsys.hsv_to_rgb(n/10,1,1 if n%2 else .75)); o=(n%5)*1.2-2.4
        r.line([((x-b[0])*K+o,(y-b[1])*K+o) for x,y in q],fill=c,width=4)
        x,y=q[len(q)//2]; r.text(((x-b[0])*K+6,(y-b[1])*K+6),k,fill=(0,0,0)); 
        import collections
        print(k,round(ln(q)),'m',dict(collections.Counter(kk)),q[0],q[-1])
    im.crop((80,480,1290,1290)).save(sys.argv[2])
