import json
p='data/kits-real.json'
D=json.load(open(p))
# Austria: tabel kit Wikipedia 2025/26 (Rapid Mizuno = 2026/27)
R=[(0,'Macron',['Frankstahl']),(1,'Macron',['Mapei']),(2,'Adidas',['Backaldrin','Kornspitz']),
(3,'Mizuno',['Wien Energie']),(4,'Puma',['Red Bull']),(5,'Erreà',[]),(6,'Jako',['Cashpoint']),
(7,'Nike',['Puntigamer']),(8,'Hummel',['Oberbank']),(9,'Adidas',['Eggerglas']),
(10,'Puma',['CATL']),(11,'Adidas',['RZ Ökostrom'])]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":s,"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
