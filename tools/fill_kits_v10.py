import json
p='data/kits-real.json'
D=json.load(open(p))
def mk(i,maker=None,sponsor=None):
    k=D['clubs'].setdefault(f"real-{i}",{"sponsor":[],"maker":None})
    if maker: k['maker']=maker
    if sponsor is not None: k['sponsor']=sponsor
    if k.get('maker') is None: k.pop('maker')
def home(i,c1,c2,pat): D['home'][f"real-{i}"]=[c1,c2,pat]

# ---- Liga besar (5) ----
mk(330,sponsor=['Baghdadi Capital'])           # Real Sociedad (Joma, sponsor dada Baghdadi Capital)
for i,c1,c2,pt in [
 (103,'#ffffff','#e51e25','sash'),   # Monaco putih-merah diagonal
 (109,'#6ec1e4','#13244a','solid'),  # Le Havre
 (114,'#0b0f2b','#7fc4e8','solid'),  # Paris FC
 (116,'#f2c200','#d11a2a','stripes'),# Lens
 (117,'#0b8fd8','#ffffff','solid'),  # Strasbourg
 (127,'#111111','#e1000f','solid'),  # Eintracht Frankfurt
 (133,'#0a3c8a','#111111','stripes'),# Paderborn
 (134,'#111111','#ffffff','solid'),  # Elversberg
 (169,'#8e1f2f','#f0a500','solid'),  # Roma
 (172,'#ae0723','#0b2a5b','stripes'),# Cagliari
 (173,'#1d5fb0','#ffffff','solid'),  # Como
 (174,'#ffd100','#004293','stripes'),# Frosinone
 (175,'#ad191a','#0b2a5b','halves'), # Genoa
 (185,'#111111','#ff6a00','solid'),  # Venezia
 (324,'#2574ba','#ffffff','stripes'),# Malaga
]: home(i,c1,c2,pt)

# ---- Belgia (maker 2026/27 terverifikasi) ----
for i,m in [(12,'Puma'),(13,'Castore'),(14,'Craft'),(15,'Nike'),(16,'Erreà'),(17,'Erreà'),(20,'Jako'),(23,'Stanno'),(27,'Macron')]: mk(i,m)
for i,c1,c2,pt in [
 (12,'#1f8f3a','#111111','stripes'),(13,'#0067b1','#111111','hoops'),(14,'#0451a0','#ffffff','solid'),
 (15,'#024d9d','#ffffff','solid'),(16,'#ca2128','#ffffff','solid'),(17,'#ecba45','#d11a2a','solid'),
 (23,'#d31929','#ffffff','solid'),(24,'#111111','#ffffff','stripes'),(27,'#d11a2a','#ffffff','solid'),
]: home(i,c1,c2,pt)

# ---- Skotlandia ----
for i,m in [(288,'Macron'),(290,'Macron'),(291,'Erreà'),(292,"O'Neills"),(293,'Hummel'),(296,'Macron'),(297,'Umbro'),(298,'Puma'),(299,'Macron')]: mk(i,m)
for i,c1,c2,pt in [
 (288,'#e21b22','#ffffff','solid'),(290,'#002159','#ffffff','solid'),(291,'#fe6700','#111111','solid'),
 (292,'#1b2a5e','#ffffff','solid'),(293,'#931f2f','#ffffff','solid'),(294,'#038347','#ffffff','sleeves'),
 (295,'#1b4f9c','#ffffff','stripes'),(296,'#f4a504','#7b1d3a','band'),(298,'#0a3d91','#ffffff','solid'),
 (299,'#111111','#ffffff','stripes'),
]: home(i,c1,c2,pt)

# ---- Austria ----
for i,m in [(0,'Macron'),(1,'Macron'),(2,'Adidas'),(3,'Mizuno'),(5,'Erreà'),(7,'Nike')]: mk(i,m)
for i,c1,c2,pt in [
 (0,'#4d227f','#ffffff','solid'),(1,'#cc0c0f','#ffffff','solid'),(2,'#111111','#ffffff','solid'),
 (3,'#0b8a3e','#ffffff','solid'),(4,'#ffffff','#d11a2a','solid'),(7,'#111111','#ffffff','solid'),
 (8,'#0a7d4a','#ffffff','solid'),(9,'#2392ce','#ffffff','solid'),(10,'#009b46','#ffffff','solid'),
]: home(i,c1,c2,pt)

# ---- Swiss ----
for i,m in [(350,'Nike'),(353,'Erreà'),(361,'Adidas')]: mk(i,m)
for i,c1,c2,pt in [
 (353,'#ffffff','#111111','solid'),(354,'#02417f','#ffffff','solid'),(355,'#ed2121','#ffffff','solid'),
 (356,'#027d3f','#ffffff','solid'),(357,'#c8070a','#ffffff','solid'),(359,'#ffffff','#1b3f8f','solid'),
 (361,'#672331','#ffffff','solid'),
]: home(i,c1,c2,pt)

# ---- Yunani ----
for i,m in [(139,'Nike'),(147,'Adidas'),(148,'Macron'),(149,'Adidas'),(144,'Macron'),(146,'Puma'),(142,'Capelli Sport')]: mk(i,m)
for i,c1,c2,pt in [
 (139,'#ffd100','#111111','stripes'),(140,'#f9ce10','#111111','solid'),
 (142,'#002658','#ffffff','solid'),(149,'#00863d','#ffffff','solid'),
]: home(i,c1,c2,pt)

# ---- Denmark ----
mk(70)  # placeholder tidak dibuat
D['clubs'].pop('real-70',None)
for i,m,sp in [(72,'Hummel',None),(73,'Adidas',None),(74,'Puma',['Sydbank']),(75,'Nike',None),(80,'Hummel',None)]: mk(i,m,sp)
for i,c1,c2,pt in [
 (71,'#ffffff','#0a2a6c','solid'),(72,'#f4e400','#0b2f8f','solid'),(73,'#ffffff','#0d2bb8','solid'),
 (75,'#fef400','#111111','solid'),(81,'#0f8a4b','#ffffff','solid'),
]: home(i,c1,c2,pt)

# ---- Ceko ----
for i,m in [(54,'Puma'),(56,'Puma'),(57,'Macron'),(58,'Jako'),(59,'Nike'),(60,'Macron'),(63,'Macron'),(69,'Castore')]: mk(i,m)
for i,c1,c2,pt in [
 (56,'#2a8722','#ffffff','solid'),(57,'#ffffff','#01609e','solid'),(60,'#d6001c','#0b2f8f','solid'),
 (63,'#0e7a43','#ffffff','solid'),
]: home(i,c1,c2,pt)

json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
print(len(D['clubs']),len(D['home']))
