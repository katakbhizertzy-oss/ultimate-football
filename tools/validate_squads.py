import re,glob,collections,sys
def parse(path_glob='squads/*.txt'):
    S={}
    for f in sorted(glob.glob(path_glob)):
        for ln in open(f,encoding='utf-8'):
            ln=ln.strip()
            if not ln or ln.startswith('#'): continue
            cid,rest=ln.split('|',1)
            groups=rest.split(';')
            flat=[]
            for g in groups:
                for it in g.split(','):
                    it=it.strip()
                    if it=='~': flat.append((None,None)); continue
                    m=re.match(r'^(.*?)\s+(\d+)$',it)
                    if m: flat.append((m.group(1).strip(),int(m.group(2))))
                    elif re.match(r'^[^\d]+$',it): flat.append((it,0))
                    else: print('BAD ITEM',cid,repr(it))
            S[int(cid)]=(flat,[len(g.split(',')) for g in groups])
    return S
if __name__=='__main__':
    S=parse()
    seen=collections.defaultdict(list)
    for cid,(fl,sh) in S.items():
        if len(fl)!=16 or sh!=[1,4,3,3,5]: print('SHAPE',cid,len(fl),sh)
        nums=[n for _,n in fl if n]
        if len(set(nums))!=len(nums): print('NUMDUP',cid,[n for n,c in collections.Counter(nums).items() if c>1])
        names=[n for n,_ in fl if n]
        if len(set(names))!=len(names): print('NAMEDUP in club',cid)
        for n,_ in fl:
            if n and '?' in n: print('QMARK',cid,n)
            seen[n].append(cid)
    for n,c in seen.items():
        if len(c)>1: print('XCLUB',n,c)
    print(len(S),'clubs parsed')
