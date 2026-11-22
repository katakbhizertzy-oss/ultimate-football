import json
p='data/kits-real.json'
D=json.load(open(p))
# v20: HNL Kroasia (tabel kit Wikipedia 2025/26; Istra Joma dan Varazdin Macron dikonfirmasi untuk 2026/27 oleh FH/FKA)
R=[(44,'Castore','PSK'),(45,'Alpas','Kömmerling'),(46,'Adidas','Tommy'),(47,'Joma','Favbet'),(48,'Joma','Germania'),
(49,'Macron','Favbet'),(50,'2Rule','Mészáros'),(52,'Macron','BURAI'),(53,'Jako','Belupo')]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":[s],"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
