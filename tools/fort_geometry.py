"""Extract only mapped fort features from saved OpenStreetMap API bbox responses."""
from pathlib import Path
import json
tools=Path(__file__).parent
points={'Pune Gate','Kalyan Gate','Maha Darwaja','Mena Darwaja','Nagarkhana','Shri Jagadishwar Temple','Takmak Tok','Shri Shirkai Devi Mandir','Kaleshwari Bastion','Gunjawane Darwaja','Mahadarwaja','Balekilla maha darwaja'}
features=[]
for fort in ['raigad','rajgad','sinhagad']:
    elements=json.loads((tools/(fort+'-osm.json')).read_bytes())['elements']
    coords={e['id']:[e['lon'],e['lat']] for e in elements if e['type']=='node'}
    for item in elements:
        tag=item.get('tags',{})
        name=tag.get('name:en') or tag.get('name','')
        if item['type']=='node' and name in points:
            typ='Point'
            kind='landmark'
            geo=coords[item['id']]
        elif item['type']=='way':
            if tag.get('natural')=='water':kind='water'
            elif tag.get('highway') in ('path','steps','footway'):kind='path'
            elif tag.get('barrier')=='city_wall':kind='wall'
            elif tag.get('historic') in ('castle','fort'):kind='boundary'
            elif tag.get('historic')=='ruins' or tag.get('building')=='ruins':kind='ruin'
            elif tag.get('building'):kind='building'
            else:continue
            pts=[coords[n] for n in item['nodes']]
            if kind in ('path','water'):
                cx,cy={'raigad':(73.444444,18.236111),'rajgad':(73.6825,18.246111),'sinhagad':(73.755269,18.365664)}[fort]
                if not any(abs(x-cx)<.012 and abs(y-cy)<.012 for x,y in pts):continue
                if any(abs(x-cx)>.047 or abs(y-cy)>.047 for x,y in pts):continue
            typ='Polygon' if pts[0]==pts[-1] else 'LineString'
            geo=[pts] if typ=='Polygon' else pts
        else:continue
        features.append(dict(type='Feature',id=item['type']+'/'+str(item['id']),properties=dict(fort=fort,name=name,kind=kind),geometry=dict(type=typ,coordinates=geo)))
out=tools.parent/'dist/assets/map/fort-features.geojson'
out.write_text(json.dumps(dict(type='FeatureCollection',attribution='© OpenStreetMap contributors',license='https://opendatacommons.org/licenses/odbl/1-0/',features=features),ensure_ascii=False),encoding='utf8')
print(len(features),'mapped features')