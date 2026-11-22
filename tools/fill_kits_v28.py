import json
p='data/kits-real.json'
D=json.load(open(p))
# v28: Liga Premier Rusia (tabel kit Wikipedia 2025/26; 2026/27 dari FH/FKA: Akron, Krasnodar, Rubin, Dynamo Makhachkala, Lokomotiv buat sendiri; CSKA Primera + R-Pharm)
R=[(272,'Joma','Akhmat'),(273,'In-house','Fonbet'),(274,'Jako','Rostec'),(275,'Primera','R-Pharm'),(276,'In-house','Magnit'),
(277,'Bosco','BetBoom'),(278,'In-house','Winline'),(279,'Primera','EcoGas'),(280,'Puma','Fonbet'),(282,'Kelme','Fonbet'),
(283,'In-house','RZD'),(285,'In-house','Kazanorgsintez'),(286,'Jögel','Lukoil'),(287,'Jögel','Gazprom')]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":[s],"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
