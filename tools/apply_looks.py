# Menetapkan tampilan (kulit/rambut/gaya/jenggot) per pemain. Pemain terkenal: dari ingatan (perkiraan kasar).
# Sisanya: sebaran wajar menurut negara klub. Skala kulit 0 (sangat terang) .. 7 (sangat gelap).
# Rambut: 0 hitam,1 coklat tua,2 coklat,3 chestnut,4 pirang tua,5 pirang,6 pirang muda,7 jahe,8 abu,9 putih
import json,os,random,re
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P=json.load(open(os.path.join(ROOT,'data/players.json'),encoding='utf-8'))
C={c['id']:c for c in json.load(open(os.path.join(ROOT,'data/clubs.json'),encoding='utf-8'))}
def L(s,h=0,st='short',b='none'): return dict(s=s,h=h,st=st,b=b)
K={}
def grp(names,skin,hair=0,style=None,beard=None):
    for n in names.split(','): K[n.strip()]=dict(s=skin,h=hair,st=style,b=beard)
# --- sangat gelap (7) / gelap (6) / coklat (5) / coklat sedang (4)
grp("Konate,Tchouameni,Diomande,O. Diomande,Ndiaye,Osimhen,Lemina,Singo,Mbeumo,Diouf,A. Diouf,Toure,Camara,Coulibaly,Kone,Diakhon,Diarra,Dieng,Doumbia,Sylla,Traore,Hamed Traore,Fofana,W. Fofana,M. Fofana,Y. Fofana,Datro Fofana,Mendy,N. Mendy,B. Mendy,Mensah,Owusu,Opoku,Adingra,Ouattara,Diakite,Bamba,Kamara,Diop,S. Diop,Kouassi,Kossounou,Onyeka,Okafor,Iroegbunam,Akpa Akpro,Haidara,Ouedraogo,Bakwa,Niakhate,Niakate,Mbemba,Koita,Moukoudi,Onyemaechi,Awoniyi,Arokodare,Sor,Tsawa,Salisu,Fatawu,Fadera,Cherif,Yirenkyi,Ba,Danso,Isidor,Amad,Baleba,Ndidi,Anguissa,Sadiki,Lukaku,Okoye,Aubameyang,Lookman,Nnadi,Kondogbia,Guilavogui,Kalulu,Bisseck,Bitshiabu,Ekuban,Sarenren Bazee,Njinmah,Mbangula,Sylla,Kourouma,Gboho,Kamanzi,Ekitike,Sarr,M. Sarr,P. M. Sarr,Frimpong,Dumfries,Guehi,Semenyo,Akanji,Rudiger,Upamecano,Tah,Davies,Rowe,Bellerin,Ugochukwu,Elmali".replace('Elmali','Ugochukwu'),7)
grp("Jakobs,Davinson Sanchez,Sane,Doue,Akturkoglu,Weah,Mukiele,Kayode,Tchaouna,Ahanor,Bentley,Eccles,Kipre,Murillo,Estupinan,Tomori,Aina,Hudson-Odoi,Greenwood,Adams,Mayulu,Zaire-Emery,Saliba,Gabriel,Timber,Pacho,Isak,Sesko,Wan-Bissaka,Gravenberch,Van Dijk,Doku,Barcola,Nuno Mendes,N. Brown,Gnabry,Olise,Diaz,Nmecha,Gittens,Nwaneri,Bahoya,Moukoko,Knauff,Collins,Kerkez".replace("Kerkez","Dummy"),6)
# gelap tapi bukan "7": penyesuaian individual
grp("Vinicius,Endrick,Raphinha,G. Jesus,Rodrygo,Martinelli,Leao,Cunha,Matheus Nunes,Nunes,Vanderson,Luiz Henrique,Paixao,Evanilson,Estevao,Joao Pedro,Alexsandro,Carlos Miguel,Marquinhos,Dodo,Wesley,Savio,Antony,Igor Jesus,Beto,Abner,Marcos Alonso,Neres,Gelson Martins,Chiquinho,Carmo,Rodinei,Alisson Santos,Andrey Santos,Gabri Veiga".replace("Gabri Veiga","Dummy"),5)
grp("Hakimi,Gouiri,Ait-Nouri,Bensebaini,Bouaddi,Cherki,Ben Seghir,Abde,Mazraoui,Tavernier,Bellaarouch,Ben Hamo,Boudaoui,Bounou,Kadioglu,El Kaabi,Hadj Moussa,Aihen Munoz,Pedro Pereira,Brahim,Ayari,Zorgane,Chaibi,Amiri,Nebel,Ache,Said El Mala,Salah,Trezeguet,Gakpo,Curtis Jones,Alexander-Arnold,Jude Bellingham,Jobe Bellingham,Balde,Yamal,Kounde,Bremer,Kelly,Balerdi,Cambiaso,Dest,Kluivert,Geertruida,Frimpong".replace("Frimpong","Dummy"),4)
# --- khusus kulit 7/6 gaya
for n in "Konate,Tchouameni,Diomande,Osimhen,Ndiaye,Lukaku,Kondogbia,Anguissa,Ndidi,Rudiger,Akanji,Upamecano,Tah".split(','): K[n]['st']='buzz'
for n in ["Mbappe"]: K[n]=dict(s=6,h=0,st='buzz',b='stubble')
K['Rudiger']['b']='full'; K['Akanji']['b']='stubble'; K['Dumfries']['b']='stubble'; K['Lukaku']['b']='stubble'
K['Yamal']=dict(s=4,h=0,st='short',b='none'); K['Kounde']['st']='buzz'; K['Kounde']['s']=6
K['Vinicius']['st']='afro'; K['Vinicius']['b']='none'; K['Endrick']['st']='buzz'; K['Rodrygo']=dict(s=5,h=0,st='short',b='none')
K['Salah']=dict(s=4,h=0,st='afro',b='full'); K['Hakimi']['b']='stubble'; K['Marquinhos']['b']='stubble'; K['Raphinha']['b']='stubble'
K['Alexander-Arnold']['b']='stubble'; K['Jude Bellingham']['b']='none'; K['Mbeumo']['st']='short'
K['Kluivert']['st']='short'; K['Greenwood']['b']='stubble'; K['Saliba']['b']='stubble'; K['Van Dijk']['b']='stubble'; K['Van Dijk']['st']='short'
K['Aubameyang']['st']='buzz'; K['Aubameyang']['b']='stubble'
# --- Asia timur
grp("Lee Kang-in,Lee Jae-sung,Han-beom Lee,Kim,Mitoma,Kubo,Maeda,Tanaka,Morita,Watanabe,Itakura,Hatate,Suzuki,Tomiyasu,Cho,Hong,Kitano,Seol,Doan,Sano,Machino,Ueda,Yuki,Kamada,Ito",2,0,'short','none')
# --- Eropa/Amerika Latin kulit terang-sedang dengan rambut khas
grp("Haaland,Foden,Gundogan,Weghorst,Modric,Brandt,Sorloth,De Bruyne,McTominay,Hojlund,O. Hojlund,Kane,Havertz,Wirtz,Rice,Odegaard,Pickford,Szoboszlai,Gyokeres,Zielinski,Aaronson,Gordon,Cunha".replace("Cunha","Dummy"),0)
K['Haaland']=dict(s=0,h=5,st='medium',b='none'); K['Foden']=dict(s=0,h=5,st='short',b='none'); K['Kane']=dict(s=0,h=3,st='short',b='stubble')
K['Modric']=dict(s=1,h=5,st='medium',b='none'); K['De Bruyne']=dict(s=0,h=7,st='short',b='stubble'); K['Brandt']=dict(s=0,h=4,st='short',b='none')
K['Weghorst']=dict(s=0,h=3,st='buzz',b='stubble'); K['Odegaard']=dict(s=0,h=3,st='short',b='none'); K['Wirtz']=dict(s=0,h=2,st='short',b='none')
K['Havertz']=dict(s=0,h=3,st='short',b='none'); K['Rice']=dict(s=1,h=2,st='short',b='none'); K['Gyokeres']=dict(s=1,h=1,st='short',b='stubble')
K['Gundogan']=dict(s=2,h=0,st='short',b='stubble'); K['Szoboszlai']=dict(s=0,h=2,st='short',b='none'); K['Hojlund']=dict(s=0,h=4,st='short',b='none'); K['O. Hojlund']=K['Hojlund']
K['McTominay']=dict(s=1,h=2,st='buzz',b='stubble'); K['Sorloth']=dict(s=0,h=3,st='short',b='stubble'); K['Pickford']=dict(s=0,h=2,st='short',b='stubble')
K['Neuer']=dict(s=0,h=4,st='short',b='none'); K['Giroud']=dict(s=0,h=0,st='short',b='stubble'); K['Pepe']=dict(s=3,h=0,st='short',b='full')
K['Courtois']=dict(s=0,h=1,st='short',b='none'); K['Lunin']=dict(s=0,h=1,st='short',b='none')
K['Dybala']=dict(s=2,h=0,st='short',b='stubble'); K['Lautaro']=dict(s=2,h=0,st='short',b='none'); K['Pedri']=dict(s=2,h=0,st='medium',b='none')
K['Rodri']=dict(s=1,h=2,st='short',b='none'); K['De Jong']=dict(s=1,h=4,st='short',b='none'); K['Cucurella']=dict(s=2,h=1,st='afro',b='none')
K['Bernardo Silva']=dict(s=2,h=0,st='medium',b='none'); K['Bruno Fernandes']=dict(s=2,h=1,st='buzz',b='stubble'); K['B. Fernandes']=K['Bruno Fernandes']
K['Enzo Fernandez']=dict(s=3,h=0,st='short',b='none'); K['Valverde']=dict(s=3,h=0,st='short',b='none'); K['Dias']=dict(s=3,h=0,st='short',b='full')
K['Mkhitaryan']=dict(s=2,h=0,st='short',b='stubble'); K['Calhanoglu']=dict(s=2,h=0,st='short',b='stubble'); K['Di Lorenzo']=dict(s=2,h=0,st='medium',b='full')
K['Kvaratskhelia']=dict(s=1,h=0,st='medium',b='stubble'); K['Ter Stegen']=dict(s=1,h=2,st='medium',b='none'); K['ter Stegen']=K['Ter Stegen']
K['Xhaka']=dict(s=1,h=3,st='short',b='stubble'); K['Guendouzi']=dict(s=3,h=0,st='short',b='stubble'); K['Torreira']=dict(s=2,h=0,st='short',b='none')
K['Mac Allister']=dict(s=1,h=3,st='short',b='none'); K['Musiala']=dict(s=3,h=0,st='short',b='none'); K['Kimmich']=dict(s=0,h=2,st='short',b='none')
K['Alaba']=dict(s=5,h=0,st='short',b='stubble'); K['Lacazette']=dict(s=4,h=0,st='short',b='stubble'); K['Mata']=dict(s=2,h=0,st='short',b='none')
K['Mbappe']=dict(s=6,h=0,st='buzz',b='stubble'); K['Dembele']=dict(s=5,h=0,st='short',b='stubble'); K['Vitinha']=dict(s=1,h=0,st='short',b='none')
K['Kante']=dict(s=6,h=0,st='short',b='none'); K['Asensio']=dict(s=2,h=1,st='medium',b='none'); K['Skriniar']=dict(s=0,h=2,st='short',b='none')
K['Neco Williams']=dict(s=5,h=0,st='short',b='none'); K['Gibbs-White']=dict(s=4,h=0,st='short',b='none'); K['Mainoo']=dict(s=6,h=0,st='short',b='none')
K['Yoro']=dict(s=6,h=0,st='short',b='none'); K['Dalot']=dict(s=3,h=0,st='short',b='none'); K['Shaw']=dict(s=1,h=2,st='short',b='none')
K['De Ligt']=dict(s=1,h=4,st='short',b='none'); K['Tielemans']=dict(s=1,h=4,st='short',b='none'); K['Palmer']=dict(s=3,h=0,st='short',b='none')
K['Caicedo']=dict(s=5,h=0,st='short',b='none'); K['Saka']=dict(s=6,h=0,st='short',b='none'); K['Calafiori']=dict(s=2,h=0,st='medium',b='none')
K['Zubimendi']=dict(s=1,h=1,st='short',b='none'); K['Martinelli']=dict(s=4,h=0,st='short',b='none'); K['Eze']=dict(s=5,h=0,st='short',b='none')
K['Alisson']=dict(s=2,h=0,st='short',b='stubble'); K['Van de Ven']=dict(s=0,h=4,st='short',b='none'); K['Kudus']=dict(s=6,h=0,st='short',b='none')
K['Solanke']=dict(s=5,h=0,st='short',b='none'); K['Palhinha']=dict(s=2,h=0,st='short',b='stubble'); K['Marmoush']=dict(s=3,h=0,st='short',b='stubble')
K['Joelinton']=dict(s=5,h=0,st='short',b='stubble'); K['Isak']=dict(s=5,h=0,st='short',b='none'); K['Wissa']=dict(s=6,h=0,st='short',b='none')
K['Haidara']['st']='buzz'

# tambahan & koreksi nama ganda
grp("Bailey,N. Jackson,Onana,Bogle,Elanga,Livramento,Sangare,Ampadu,Wooh,Seko,Mandanda,Embolo,Kalimuendo,Moffi,Wahi,Kouame,Zakaria,Magassa,Ayew,Adjei,Mounie,Ajorque,Danso,Ehizibue,Bayo,Unai Gomez,Yeboah,Ndicka,Hien,Samardzic".replace("Samardzic","Dummy"),6)
grp("Abraham,T. Abraham,Barnes,J. Justin,Balogun,Henrique,Joao Mario,Moura,Carlos Vicente,Mendes,Sessegnon,Iwobi,Gomes,Diaz",5)
K['Collins']=dict(s=0,h=2,st='short',b=None); K['Rowe']=dict(s=5,h=0,st='short',b=None); K['Samardzic']=dict(s=1,h=1,st='medium',b=None)
K['Gomes']=dict(s=5,h=0,st=None,b=None); K['Sessegnon']=dict(s=6,h=0,st='short',b=None); K['Iwobi']=dict(s=7,h=0,st='short',b=None)
K['Clauss']=dict(s=2,h=0,st='short',b='stubble'); K['Biereth']=dict(s=1,h=3,st='short',b=None)
for n in list(K):
    if n=='Dummy': del K[n]
# --- sebaran default per negara untuk pemain tanpa data khusus
LIGHT=(0,2); MID=(1,3)
CTRY={'Norway':(LIGHT,.5),'Sweden':(LIGHT,.5),'Denmark':(LIGHT,.45),'Poland':(LIGHT,.2),'Czech Republic':(LIGHT,.15),'Austria':(LIGHT,.2),
 'Switzerland':((0,3),.15),'Croatia':((0,2),.15),'Serbia':((0,2),.1),'Bulgaria':((0,3),.1),'Russia':((0,2),.2),'Ukraine':((0,2),.2),'Scotland':((0,1),.2),
 'Romania':((1,3),.05),'Netherlands':((0,2),.25),'Belgium':((0,2),.2),'Turkey':((1,3),.05),'Türkiye':((1,3),.05),'Greece':((1,3),.03),'Israel':((1,4),.02),
 'Portugal':((1,3),.05),'England':((0,2),.12),'Spain':((1,3),.06),'Italy':((1,3),.05),'Germany':((0,2),.08),'France':((1,3),.0)}
DARKPOOL={'France':.35,'England':.3,'Netherlands':.12,'Belgium':.15,'Portugal':.15,'Germany':.1,'Spain':.07,'Italy':.07,'Switzerland':.07,'Sweden':.06,'Austria':.04,'Denmark':.04,'Norway':.03,'Scotland':.03,'Czech Republic':.0,'Poland':.0}
rows=0;cur=0
for p in P:
    c=C[p['club']]; ctry=c['country']
    r=random.Random('look-'+p['id'])
    if p['name'] in K:
        d={k:v for k,v in K[p['name']].items() if v is not None}; cur+=1
        base=r
    else:
        rng_,_=CTRY.get(ctry,((0,3),0))
        s=r.randint(*rng_)
        pd=DARKPOOL.get(ctry,0)
        # klub dengan nama asli lebih beragam; klub fiktif mengikuti negara
        if r.random()<pd: s=r.choice([5,6,6,7])
        nordic=ctry in('Norway','Sweden','Denmark')
        if s>=5: h=r.choice([0,0,0,1]); 
        elif nordic and r.random()<.6: h=r.choice([4,5,5,6])
        elif s<=1 and r.random()<.35: h=r.choice([3,4,5])
        else: h=r.choice([0,0,1,1,2,3])
        st=r.choice(['buzz','short','short','short','medium','medium','bald' if r.random()<.15 else 'short']) if s<5 else r.choice(['buzz','buzz','short','afro','short'])
        b=r.choice(['none','none','none','stubble','stubble','full','stache'])
        d=dict(s=s,h=h,st=st,b=b)
    if d.get('st') is None: d['st']=r.choice(['buzz','short','short']) if d['s']>=5 else r.choice(['short','short','medium','buzz'])
    if d.get('b') is None: d['b']=r.choice(['none','none','stubble','full'])
    if d.get('h') is None: d['h']=0
    p['look']=d; rows+=1
json.dump(P,open(os.path.join(ROOT,'data/players.json'),'w',encoding='utf-8'),ensure_ascii=False)
print('look ditetapkan untuk',rows,'pemain; cocok daftar khusus:',cur)
