import json
p='data/kits-real.json'
D=json.load(open(p))
# v16: kit 2026/27 dari tabel "personnel and kits" Wikipedia (Skotlandia dan Yunani), disalin per klub.
# Skotlandia (musim 2026/27): perubahan sponsor dada Falkirk, Motherwell; St Johnstone baru dapat sponsor.
S=[(288,'Macron',['Texo Group']),(289,'Adidas',['Dafabet']),(290,'Macron',['Crown Engineering']),
(291,'Erreà',['Quinn Casino']),(292,"O'Neills",['McEwan Fraser Legal']),(293,'Hummel',['Stellar Omada']),
(294,'Reebok',['Bevvy.com']),(295,'Hummel',['James Frew']),(296,'Macron',['Lime']),
(297,'Umbro',['Unibet']),(298,'Puma',['MandM']),(299,'Macron',['Consilium'])]
# Yunani Super League 1 2026/27
G=[(139,'Nike',['Pame Stoixima']),(138,'Erima',['Tutu Deals']),(140,'Nike',['Novibet']),(141,'Nike',['Aktor']),
(142,'Capelli Sport',['Novibet']),(143,'Erima',['Venetis Bakery']),(144,'Macron',['Novibet']),
(145,'Erreà',['Superbet']),(146,'Puma',['Betsson']),(147,'Adidas',['Stoiximan']),
(149,'Adidas',['Superbet']),(150,'Erreà',['Novibet']),(148,'Macron',['Superbet']),(151,'Admiral',['Elabet'])]
for i,m,s in S+G: D['clubs'][f"real-{i}"]={"sponsor":s,"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
print(len(D['clubs']))
