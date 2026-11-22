import json
p='data/kits-real.json'
D=json.load(open(p))
# v27: UPL Ukraina (tabel kit 2025/26; FC Kharkiv Adidas dan Chornomorets Kelme dari FKA 2026/27)
R=[(382,'New Balance',['GG.BET']),(383,'Bavovna',['Epicentr']),(384,'Adidas',['Whitebit']),(385,'Kelme',['betking']),
(386,'Nike',['Lvivske']),(387,'Nike',['Svitanok']),(388,'Skidan',['Rudomain']),(389,'Macron',['FavBet']),
(391,'Buntar',['betking']),(392,'Jako',['FavBet']),(393,'Nike',['BGV Group']),(394,'Puma',['FavBet']),(395,'Puma',[]),
(381,'Kelme',[])]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":s,"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
