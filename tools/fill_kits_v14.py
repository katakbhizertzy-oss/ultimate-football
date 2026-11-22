import json
p='data/kits-real.json'
D=json.load(open(p))
# Skotlandia: tabel kit Wikipedia 2025/26; merek 2026/27 (Aberdeen Macron, Hibs Reebok) dari daftar supplier terbaru
R=[(288,'Macron',['Texo Group']),(289,'Adidas',['Dafabet']),(290,'Macron',['Crown Engineering']),
(291,'Erreà',['Quinn Casino']),(292,"O'Neills",['Crunchy Carrots']),(293,'Hummel',['Stellar Omada']),
(294,'Reebok',['Bevvy.com']),(295,'Hummel',['James Frew']),(296,'Macron',['G4 Claims']),
(297,'Umbro',['Unibet']),(299,'Macron',['Consilium'])]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":s,"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
