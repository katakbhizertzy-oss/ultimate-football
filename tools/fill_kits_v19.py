import json
p='data/kits-real.json'
D=json.load(open(p))
# v19: Ekstraklasa 2026/27 (tabel kit Wikipedia: merek + sponsor utama; semua klub juga memakai Lotto di tengah dada)
R=[(220,'Puma','ROB-HUT'),(221,'Macron','Superbet'),(222,'Reebok','Superbet'),(223,'Macron','Superbet'),
(224,'4F','Imperium Truck'),(225,'Macron','Superbet'),(226,'Adidas','Plus500'),(227,'Macron','Lublin'),
(228,'4F','Lebull'),(229,'Capelli Sport','Port Szczecin'),(230,'Adidas','Enea'),(231,'Adidas','Hisense'),
(232,'Macron','Zdrovo'),(233,'Macron','Newport'),(234,'Adidas','BrainMax'),(235,'Kappa','Superbet'),
(236,'Adidas','Orlen'),(237,'Nike','KGHM')]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":[s],"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
