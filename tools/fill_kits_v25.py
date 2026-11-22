import json
p='data/kits-real.json'
D=json.load(open(p))
# v25: First League Bulgaria (tabel kit Wikipedia 2025/26; merek 2026/27 dari FKA: Arda, CSKA 1948, Ludogorets, Spartak Jako; Dunav Erima; CSKA Sofia sponsor WinBet)
R=[(30,'Jako','efbet'),(31,'Macron','WinBet'),(32,'Erima','WinBet'),(33,'Jako','efbet'),(34,'Macron','WinBet'),
(35,'Macron','Armeets'),(37,'Adidas','PalmsBet'),(38,'Joma','WinBet'),(39,'Macron','8888.bg'),(40,'Jako','efbet'),
(41,'Uhlsport','8888.bg'),(42,'Joma','bet365'),(43,'Jako','efbet')]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":[s],"maker":m}
D['clubs']['real-36']={"sponsor":[],"maker":"Erima"}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
