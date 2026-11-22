import json
p='data/kits-real.json'
D=json.load(open(p))
# v22: Eliteserien 2026 (tabel kit Wikipedia: merek + sponsor utama)
R=[(204,'Umbro','Sparebanken Møre'),(205,'Puma','SpareBank 1 NN'),(206,'Craft','OBOS'),(207,'Puma','OBOS'),
(208,'Macron','Sparebanken Norge'),(209,'Hummel','OBOS'),(210,'Puma','SpareBank 1 Nordmøre'),(211,'Puma','Romerike Sparebank'),
(212,'Adidas','Sparebanken Møre'),(213,'Adidas','SpareBank 1 SMN'),(214,'Nike','Sparebanken Norge'),(215,'Macron','Jotun'),
(216,'Hummel','Borregaard'),(217,'Select','SpareBank 1 NN'),(218,'Diadora','Lyse'),(219,'Adidas','OBOS')]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":[s],"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
