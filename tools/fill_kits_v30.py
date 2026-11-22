import json
p='data/kits-real.json'
D=json.load(open(p))
# v30: Sigma Olomouc Adidas (FKA 2026/27). Liga Portugal 2026/27 dicek ke tabel Wikipedia: merek dan sponsor 18 klub sudah cocok.
D['clubs'].setdefault('real-68',{"sponsor":[]})['maker']='Adidas'
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
