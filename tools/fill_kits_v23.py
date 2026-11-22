import json
p='data/kits-real.json'
D=json.load(open(p))
# v23: Allsvenskan 2026 (tabel kit Wikipedia). Degerfors: Nike sejak 2026 (FKA). Göteborg: Serneke melepas sponsor dada musim 2026 (FH), dikosongkan. Hammarby away memakai Revolut; kandang Projob.
R=[(334,'Nike',['Truecaller']),(335,'Puma',['BRA Bygg']),(336,'Nike',['Helmia']),(337,'Adidas',['Mobill Parkering']),
(338,'Select',['ITS Indeship']),(339,'Macron',['Jonab']),(340,'Craft',['Projob']),(341,'Nike',['Bredbandsval.se']),
(342,'Umbro',['Sparbanken Sjuhärad']),(343,'Craft',[]),(344,'Select',['ByggConstruct']),(345,'Select',['Mjlti Bygg']),
(346,'Puma',['Oatly']),(347,'Macron',['Mellby Gård']),(348,'Puma',['Hitachi']),(349,'Umbro',['Ntex'])]
for i,m,s in R: D['clubs'][f"real-{i}"]={"sponsor":s,"maker":m}
json.dump(D,open(p,'w'),ensure_ascii=False,indent=1)
