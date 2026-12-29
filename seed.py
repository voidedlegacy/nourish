import csv,io,json,zipfile
db=zipfile.ZipFile('usda.zip')
def rows(name):
 return csv.DictReader(io.TextIOWrapper(db.open(next(x for x in db.namelist() if x.endswith('/'+name+'.csv'))),encoding='utf-8-sig'))
ids='1008 1005 1003 1004 1079 2000 1258 1257 1253 1093 1092 1106 1162 1087 1089'.split()
foods={r['fdc_id']:[r['description'],[0]*len(ids),[]] for r in rows('food')}
for r in rows('food_nutrient'):
 if r['nutrient_id'] in ids: foods[r['fdc_id']][1][ids.index(r['nutrient_id'])]=float(r['amount'])
for r in rows('food_portion'):
 if r['modifier'] and float(r['gram_weight'])>0: foods[r['fdc_id']][2].append([r['amount']+' '+r['modifier'],float(r['gram_weight'])])
print(len(foods))
json.dump(list(foods.values()),open('public/foods.json','w'),separators=(',',':'))
