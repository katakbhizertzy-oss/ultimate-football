import json
p='data/kits-real.json'
D=json.load(open(p))
# Belgia: tabel kit Wikipedia 2025-26 (sponsor dada musim 2025/26). Merek yang berganti di 2026/27 mengikuti daftar supplier 2026/27.
R=[(22,'Adidas',['Sunweb']),(23,'Stanno',['Circus Daily']),(12,'Puma',['Golden Palace News','Volvo Automobilia']),
(24,'Kipsta',['Napoleon Score']),(13,'Castore',['Betsson.sport']),(15,'Nike',['Beobank','Wilms']),
(14,'Craft',['Baloise']),(21,'Puma',['Golden Palace News','Wanty']),(17,'Erreà',['Telenet']),
(20,'Jako',['STAR SPORT TV']),(26,'Olympic Sportswear',['Maruhan','DMM.com']),(27,'Macron',['Circus Daily']),
(28,"O'Neills",['Lotto']),(18,'Nike',['Soudal']),(29,'Patrick',['Lamett','Elindus'])]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":s,"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
