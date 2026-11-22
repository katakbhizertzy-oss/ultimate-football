import json
p='data/kits-real.json'
D=json.load(open(p))
# v21: Super liga Srbije 2026/27: hanya merek yang diverifikasi (FKA/FH/Macron). Sponsor dada tidak ada sumbernya.
for i,m in [(300,'Adidas'),(305,'Kappa'),(307,'Masita'),(304,'Macron'),(312,'Macron'),(313,'Macron'),(309,'Capelli Sport'),(310,'Capelli Sport')]:
    k=D['clubs'].setdefault(f"real-{i}",{"sponsor":[]});k['maker']=m
# Motif kandang: Crvena zvezda (garis merah-putih), Partizan (garis hitam-putih)
D['home']['real-313']=['#d11a2a','#ffffff','stripes']
D['home']['real-305']=['#111111','#ffffff','stripes']
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
