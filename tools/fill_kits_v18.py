import json
p='data/kits-real.json'
D=json.load(open(p))
def put(i,maker=None,sp=None):
    k=D['clubs'].setdefault(f"real-{i}",{"sponsor":[]})
    if maker: k['maker']=maker
    if sp is not None: k['sponsor']=sp
# v18: Swiss Super League 2026/27 (merek dari FH/FKA, sponsor hanya yang terverifikasi) dan Ceko 2026/27 (merek + dua sponsor terverifikasi)
put(350,'Nike',['yuh'])                 # Young Boys
put(351,'Macron')                       # Basel
put(352,'Macron')                       # Lausanne-Sport
put(353,'Erreà',['Chatur Hotels'])      # Lugano
put(354,'Erreà',["Otto's"])             # Luzern
put(357,'Macron')                       # Thun
put(358,'Puma')                         # Vaduz
put(361,'Adidas')                       # Servette
put(61,'Puma')                          # Zbrojovka Brno
put(65,'Joma')                          # Pardubice
put(59,'Nike',['Tipsport'])             # Slovan Liberec
put(60,'Macron',['Doosan'])             # Viktoria Plzen
put(63,'Macron')                        # Jablonec (Macron menggantikan Capelli)
# Motif kandang Liberec 2026/27: hitam / biru langit, dua paro
D['home']['real-59']=['#111111','#4aa3df','halves']
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
