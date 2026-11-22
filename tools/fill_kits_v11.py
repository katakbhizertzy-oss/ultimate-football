import json
p='data/kits-real.json'
D=json.load(open(p))
def mk(i,maker):
    k=D['clubs'].setdefault(f"real-{i}",{"sponsor":[]});k['maker']=maker
H=[ # id,c1,c2,pola  (identitas kandang klub; sumber: pengetahuan identitas 2024-25/2025-26, bukan retail 2026/27)
# Belanda
(187,'#d6001c','#ffffff','solid'),(192,'#d6001c','#ffffff','solid'),(190,'#0e7a3a','#ffffff','solid'),
(197,'#1d4fa3','#ffffff','solid'),(189,'#d11a2a','#111111','hoops'),(194,'#f2c200','#0e7a3a','solid'),
(199,'#f2c200','#0b3d91','solid'),
# Portugal
(255,'#ffffff','#111111','solid'),(248,'#f2c200','#0b3d91','solid'),(249,'#d11a2a','#0b2f8f','stripes'),
(250,'#0e7a3a','#ffffff','solid'),(239,'#111111','#ffffff','stripes'),(242,'#0e7a3a','#d11a2a','solid'),
(240,'#d11a2a','#ffffff','solid'),
# Turki
(379,'#7a1d3a','#4aa3df','stripes'),(364,'#f58220','#0b2a5b','solid'),(378,'#d11a2a','#ffffff','solid'),
(377,'#0e7a3a','#ffffff','stripes'),(374,'#f2c200','#d11a2a','stripes'),(375,'#0b2a5b','#ffffff','solid'),
(362,'#f58220','#0e7a3a','stripes'),(372,'#d11a2a','#111111','stripes'),(369,'#7a1d6b','#f2c200','stripes'),
(373,'#d11a2a','#111111','stripes'),
# Serbia
(309,'#d11a2a','#ffffff','stripes'),
# Kroasia
(46,'#ffffff','#0a2a6c','solid'),(47,'#ffffff','#0b3d91','solid'),
# Polandia
(226,'#ffffff','#0e7a3a','solid'),(225,'#0b3d91','#ffffff','solid'),(223,'#f2c200','#d11a2a','stripes'),
(231,'#d11a2a','#0b2f8f','stripes'),(220,'#d11a2a','#ffffff','stripes'),(235,'#d11a2a','#ffffff','solid'),
# Swedia
(340,'#0e7a3a','#ffffff','stripes'),(334,'#111111','#f2c200','stripes'),(335,'#f2c200','#111111','solid'),
(342,'#f2c200','#111111','stripes'),(343,'#0b3d91','#ffffff','stripes'),(345,'#d11a2a','#ffffff','solid'),
# Norwegia
(205,'#f2c200','#111111','solid'),(212,'#0b3d91','#ffffff','solid'),(214,'#d11a2a','#ffffff','solid'),
(213,'#ffffff','#111111','solid'),(218,'#0b3d91','#ffffff','solid'),(211,'#f2c200','#111111','solid'),
# Ukraina
(382,'#ffffff','#0b3d91','solid'),
# Israel
(165,'#f2c200','#0b3d91','solid'),(153,'#d11a2a','#ffffff','solid'),(162,'#0e7a3a','#ffffff','solid'),
(158,'#d11a2a','#ffffff','solid'),(152,'#f2c200','#111111','solid'),(154,'#d11a2a','#ffffff','solid'),
(163,'#f2c200','#111111','solid'),
# Rumania
(264,'#d11a2a','#0b3d91','solid'),(257,'#7a1d3a','#ffffff','solid'),(271,'#0b3d91','#ffffff','solid'),
(261,'#7a1d3a','#ffffff','stripes'),(260,'#d11a2a','#ffffff','solid'),(262,'#ffffff','#111111','stripes'),
# Bulgaria
(40,'#0e7a3a','#ffffff','solid'),(37,'#0b3d91','#ffffff','solid'),(34,'#d11a2a','#ffffff','solid'),
(35,'#0e7a3a','#ffffff','stripes'),(38,'#111111','#ffffff','stripes'),(31,'#111111','#f2c200','stripes'),
]
for i,c1,c2,pt in H: D['home'][f"real-{i}"]=[c1,c2,pt]
for i,m in [(44,'Nike'),(205,'Adidas'),(394,'Adidas')]: mk(i,m)
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
print(len(D['clubs']),len(D['home']))
