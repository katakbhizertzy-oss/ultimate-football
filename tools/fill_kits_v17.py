import json
p='data/kits-real.json'
D=json.load(open(p))
# v17: Süper Lig 2026/27 (tabel "personnel and kits" Wikipedia, sponsor dada pertama). Alanyaspor, Eyüpspor, Gaziantep tanpa sponsor dada.
T=[(362,'Puma',[]),(363,'Nike',['Otostore']),(364,'Puma',['Todini Costruzioni']),(365,'Nike',['Beko']),
(366,'Adidas',['Çaykur']),(367,'Joma',['ARCA Aero']),(368,'Umbro',['Aşkale Çimento']),(369,'Nike',[]),
(370,'Adidas',['Otokoç']),(371,'Puma',['Pasifik Holding']),(372,'Adidas',[]),(373,'Nike',['Cajun Corner']),
(374,'Umbro',['Euroil']),(375,'Adidas',['Aksa']),(376,'Adidas',['Safiport']),(377,'Hummel',['Tümosan']),
(378,'Hummel',['CoreX Holding']),(379,'Joma',['Papara'])]
for i,m,s in T: D['clubs'][f"real-{i}"]={"sponsor":s,"maker":m}
# Motif kandang tambahan dari identitas klub (bukan retail 2026/27): Sparta Rotterdam, NEC
for i,c1,c2,pt in [(202,'#d11a2a','#ffffff','halves'),(196,'#0e7a3a','#d11a2a','stripes')]:
    D['home'][f"real-{i}"]=[c1,c2,pt]
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
