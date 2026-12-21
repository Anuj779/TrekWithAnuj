"""Build continuous OSM approaches. Preserve original nodes and way IDs."""
import json, math
from pathlib import Path
root=Path(__file__).resolve().parent
routes={}
for fort,ways,end in [
    ('raigad',[1122473935,1122477085,626407313,-601923670],'Raigad plateau'),
    ('rajgad',[772034046,772034047,1151105637],'Rajgad ridge'),
    ('sinhagad',[856781949,856781948,1151105806,1530537229,860911830],'Sinhagad plateau')]:
    data=json.loads((root/(fort+'-osm.json')).read_bytes())['elements']
    if fort=='sinhagad':
        data+=json.loads((root/'way856781949.json').read_bytes())['elements']
    nodes={e['id']:[e['lon'],e['lat']] for e in data if e['type']=='node'}
    lines={e['id']:e['nodes'] for e in data if e['type']=='way'}
    joined=[]
    for way in ways:
        segment=lines[abs(way)][::1 if way>0 else -1]
        if joined:
            assert joined[-1]==segment[0]
            joined.extend(segment[1:])
        else:joined.extend(segment)
    points=[nodes[n] for n in joined]
    print(fort,len(points),round(sum(math.dist([x*105700,y*111100],[u*105700,v*111100]) for (x,y),(u,v) in zip(points,points[1:]))),'m')
    routes[fort]=dict(ways=list(map(abs,ways)),end=end,coordinates=points)
(root.parent/'dist/routes.js').write_text('// © OpenStreetMap contributors, ODbL 1.0. Local approach segments only.\nconst routes='+json.dumps(routes)+';\n',encoding='utf8')