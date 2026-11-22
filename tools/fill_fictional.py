import json,os,random,sys,re
sys.path.insert(0,os.path.dirname(__file__))
from validate_squads import parse
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=parse(os.path.join(ROOT,'tools/squads/*.txt'))
done={str(k) for k in S}
C=json.load(open(os.path.join(ROOT,'data/clubs.json'),encoding='utf-8'))
P=json.load(open(os.path.join(ROOT,'data/players.json'),encoding='utf-8'))
by={p['id']:p for p in P}
# (inisial, nama belakang) - semua fiktif, kombinasi acak
POOL={
'Austria':("A M P L K S T F J D","Huber Gruber Bauer Wagner Pichler Steiner Moser Mayer Hofer Leitner Berger Fuchs Eder Brunner Aigner Lang Egger Haas Winkler Reiter".split()),
'Belgium':("J T L M N S D W B R","Peeters Janssens Maes Jacobs Mertens Willems Claes Goossens Wouters De Smet Vermeulen Pauwels Hermans Aerts Dubois Lambert Martens Simons Declercq Bogaert".split()),
'Bulgaria':("G I P D N S K T V M","Ivanov Georgiev Dimitrov Petrov Todorov Kolev Stoyanov Nikolov Hristov Angelov Marinov Vasilev Popov Yordanov Atanasov Iliev Genchev Kostov Mihaylov Tonev".split()),
'Croatia':("M I L D N S T K J P","Horvat Kovacic Babic Maric Juric Novak Peric Knezevic Vukovic Bozic Tomic Pavlovic Matic Kovac Grgic Boras Radic Simic Lovric Zivkovic".split()),
'Czech Republic':("J T M P L D V K O R","Novak Svoboda Dvorak Cerny Prochazka Kucera Vesely Horak Nemec Pokorny Marek Pospisil Hajek Jelinek Kral Ruzicka Benes Fiala Sedlacek Dolezal".split()),
'Denmark':("M J L K S N T A C F","Jensen Nielsen Hansen Pedersen Andersen Christensen Larsen Sorensen Rasmussen Jorgensen Petersen Madsen Kristensen Olsen Thomsen Poulsen Mortensen Moller Knudsen Lund".split()),
'Greece':("G N K D A I P S T M","Papadopoulos Karagiannis Nikolaidis Georgiou Vlachos Ioannou Antoniou Makris Dimitriou Pappas Oikonomou Galanis Stavrou Lazaridis Zafeiris Mitsos Tsiolis Kostas Vasiliou Manolas".split()),
'Israel':("O E I N A Y D S T M","Cohen Levi Mizrahi Peretz Biton Dahan Avraham Friedman Malka Azoulay Katz Gabay Hadad Shapira Amar Ohana Sasson Barak Dayan Eliyahu".split()),
'Netherlands':("J M T S L R D B K N","de Vries Jansen van Dijk Bakker Visser Smit Meijer de Boer Mulder Bos Vos Peters Hendriks Dekker Brouwer de Groot Willems Kok Verhoeven".split()),
'Norway':("M J K T S A E H O N","Hansen Johansen Olsen Larsen Andersen Pedersen Nilsen Kristiansen Jensen Karlsen Johnsen Pettersen Eriksen Berg Haugen Hagen Solberg Moen Lie Strand".split()),
'Poland':("M K P T J L D S R A","Nowak Kowalski Wisniewski Wojcik Kaminski Lewandowski Zielinski Szymanski Wozniak Dabrowski Kozlowski Jankowski Mazur Kwiatkowski Krawczyk Piotrowski Grabowski Pawlak Michalski Zajac".split()),
'Portugal':("J R T D P M F B L N","Silva Santos Ferreira Pereira Oliveira Costa Rodrigues Martins Sousa Fernandes Goncalves Gomes Lopes Marques Alves Almeida Ribeiro Pinto Carvalho Teixeira".split()),
'Romania':("A I M C D V G S L R","Popescu Ionescu Popa Stan Dumitru Gheorghe Stoica Rusu Mihai Constantin Marin Dinu Toma Barbu Ene Radu Matei Serban Nistor Preda".split()),
'Russia':("A D I M S N K V E P","Smirnov Kuznetsov Popov Sokolov Lebedev Kozlov Novikov Morozov Petrov Volkov Solovyov Vasilyev Zaitsev Pavlov Semyonov Golubev Vinogradov Belov Orlov Komarov".split()),
'Scotland':("J C R A S D M K G L","Campbell Stewart Robertson Murray Reid Fraser Mitchell Cameron Henderson Ross Duncan Gray Hamilton Ferguson Boyd Kerr Munro Paterson Wallace Crawford".split()),
'Serbia':("N M S D V A L P I B","Jovanovic Petrovic Nikolic Markovic Djordjevic Stojanovic Ilic Stankovic Pavlovic Milosevic Todorovic Radovanovic Lazic Savic Kostic Vasic Mitrovic Popovic Maksimovic Zivkovic".split()),
'Sweden':("J M E O L A K N S F","Andersson Johansson Karlsson Nilsson Eriksson Larsson Olsson Persson Svensson Gustafsson Pettersson Jonsson Hansson Lindberg Lindqvist Berglund Sandberg Holm Forsberg Ekstrom".split()),
'Switzerland':("M L N D S T J P F R","Muller Meier Schmid Keller Weber Huber Schneider Steiner Fischer Gerber Brunner Baumann Frei Zimmermann Moser Widmer Wyss Graf Roth Suter".split()),
'Turkey':("M A E O S H B Y K C","Yilmaz Kaya Demir Celik Sahin Yildiz Yildirim Ozturk Aydin Ozdemir Arslan Dogan Kilic Aslan Cetin Kara Koc Kurt Ozkan Simsek".split()),
'Ukraine':("O A V M D I S Y K R","Shevchenko Bondarenko Kovalenko Boyko Tkachenko Kravchenko Kovalchuk Oliynyk Shevchuk Polishchuk Bondar Lysenko Moroz Marchenko Savchenko Rudenko Petrenko Melnyk Panasenko Hrytsenko".split()),
}
FALL=POOL['Serbia']
def key(country):
    c=country.replace('Türkiye','Turkey')
    return POOL.get(c,FALL)
n=0;cl=0
for c in C:
    cid=c['id'].split('-')[1]
    if cid in done: continue
    ini,sur=key(c['country'])
    rnd=random.Random('fict-'+c['id'])
    names=set();nums=list(range(2,100));rnd.shuffle(nums)
    for i in range(1,17):
        p=by.get(f"{c['id']}-p{i}")
        if not p: continue
        while True:
            nm=f"{rnd.choice(ini.split())}. {rnd.choice(sur)}"
            if nm not in names: names.add(nm);break
        p['name']=nm
        p['number']=1 if i==1 else nums.pop()
        n+=1
    cl+=1
json.dump(P,open(os.path.join(ROOT,'data/players.json'),'w',encoding='utf-8'),ensure_ascii=False)
print('fiktif:',n,'pemain di',cl,'klub')

# sisa: klub dengan data nyata parsial -> isi slot kosong dengan nama fiktif
P=json.load(open(os.path.join(ROOT,'data/players.json'),encoding='utf-8'))
cc={c['id']:c['country'] for c in C}
m=0
for cid in {p['club'] for p in P if re.match(r'Pemain \d+$',p['name'])}:
    ps=[p for p in P if p['club']==cid]
    used={p['number'] for p in ps if not re.match(r'Pemain \d+$',p['name'])}
    ini,sur=key(cc[cid]); rnd=random.Random('fict2-'+cid)
    names={p['name'] for p in ps}
    free=[k for k in range(2,100) if k not in used]; rnd.shuffle(free)
    for p in ps:
        if re.match(r'Pemain \d+$',p['name']):
            while True:
                nm=f"{rnd.choice(ini.split())}. {rnd.choice(sur)}"
                if nm not in names: names.add(nm);break
            p['name']=nm; p['number']=1 if p['id'].endswith('-p1') and 1 not in used else free.pop(); m+=1
json.dump(P,open(os.path.join(ROOT,'data/players.json'),'w',encoding='utf-8'),ensure_ascii=False)
print('slot parsial diisi:',m)
