import json
p='data/kits-real.json'
D=json.load(open(p))
# v26: Ligat ha'Al Israel (tabel kit Wikipedia 2025/26; Beitar memakai BJR in-house sejak 2026/27 menurut FH/FKA, sponsor Geshem)
R=[(152,'BJR','Geshem'),(153,'Umbro','Victory'),(154,'Reebok','Panorama North'),(155,'Legea','Allon Ventures'),
(156,'Lotto','Mivne'),(158,'Nike','IBI'),(159,'Diadora','White-Sakhnin'),(160,'Le Coq Sportif','Ituran'),
(161,'Le Coq Sportif','Yochelman'),(162,'Adidas','Volvo'),(163,'Lotto','Sea Breeze'),(165,'Puma','Pelephone')]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":[s],"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
