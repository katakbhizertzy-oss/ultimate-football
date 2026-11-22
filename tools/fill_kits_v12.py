import json
p='data/kits-real.json'
D=json.load(open(p))
# Denmark Superliga: Wikipedia tabel kit (sponsor kondisi musim 2024/25, belum diperbarui di sumber)
R=[(71,'Craft',['Ceres','Arbejdernes Landsbank']),(72,'Hummel',['Betano']),(73,'Adidas',['Unibet']),
(70,'Hummel',['ComeOn']),(76,'Select',['Magasin du Nord','Sparekassen']),(74,'Puma',['Sydbank']),
(75,'Nike',['DHL']),(77,'Hummel',['Albani']),(78,'Puma',['Verdo','Sparekassen Kronjylland']),
(79,'Adidas',['Jysk']),(80,'Hummel',['Sydjysk Sparekasse','Davidsen']),(81,'Capelli Sport',['Skanlux'])]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":s,"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
