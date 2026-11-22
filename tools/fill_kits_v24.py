import json
p='data/kits-real.json'
D=json.load(open(p))
# v24: SuperLiga Rumania (tabel kit Wikipedia 2025/26; Rapid Kappa dikonfirmasi 2026/27, Argeș Macron, Farul Nike, Sepsi Adidas dari FH/FKA)
R=[(256,'Macron','Vlad Cazino'),(257,'Nike','Don'),(259,'Adidas','Unibet'),(260,'Puma','Superbet'),(261,'Kappa','Superbet'),
(262,'Adidas','Superbet'),(264,'Nike','Betano'),(265,'Nike','Superbet'),(266,'2Rule','MOL'),(267,'Macron','Mr Bit'),
(268,'Adidas','Mr Bit'),(270,'Nike','Favbet'),(271,'Puma','Superbet')]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":[s],"maker":m}
D['clubs']['real-269']={"sponsor":["Diószegi"],"maker":"Adidas"}   # Sepsi OSK (FKA: Adidas, sponsor Diószegi)
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
