from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]/'dist'
def read(n):return (root/n).read_text(encoding='utf8')
def save(n,s):(root/n).write_text(re.sub(r'\?v=\d+','?v=15',s),encoding='utf8')
s=read('explore.js').replace("let focus=null;","let focus=null,satellite=true;")
s=s.replace('uniform float contours;', 'uniform float contours,natural;').replace('vec3 color=texture2D(sat,uv).rgb*mix(1.,light,.35);','vec3 color=texture2D(sat,uv).rgb*mix(1.,light,mix(.35,.16,natural));')
s=s.replace("    gl.uniform1f(gl.getUniformLocation(program,'contours')","    gl.uniform1f(gl.getUniformLocation(program,'natural'),satellite?1:0);\n    gl.uniform1f(gl.getUniformLocation(program,'contours')")
s=s.replace("async function load(){","async function load(keepCamera=false){")
s=s.replace("    const image=new Image();image.src=folder+f.id+'.webp';","    const suffix=satellite?'-natural.webp':'.webp';\n    const image=new Image();image.src=folder+f.id+suffix;")
s=s.replace('folder+f.id+"-wide.webp?v=12"',"folder+f.id+'-wide'+suffix+'?v=15'")
s=s.replace("$('#status').hidden=true;section=false;home();","""$('#status').hidden=true;
    $('#layer').textContent=satellite?'Relief':'Satellite';
    $('#quality').textContent=satellite?'Sentinel-2 · 10 m':'Shaded relief';
    if(keepCamera===true){sync()}else{section=false;home()}""")
s=s.replace("}catch(error){$('#status').textContent", """}catch(error){
    if(token!==serial)return;
    if(satellite){satellite=false;load(keepCamera);return}
    $('#status').textContent""")
s=s.replace("schedule();$('#quality').textContent=visible?'50 m contours':'Shaded relief';", "schedule();")
s=s.replace("$('#tilt').onclick", "$('#layer').onclick=()=>{satellite=!satellite;load(true)};\n$('#tilt').onclick")
s=s.replace("addEventListener('hashchange',load)", "addEventListener('hashchange',()=>load())")
save('explore.js',s)
s=read('map.html').replace('Interactive relief map','Interactive satellite and relief map').replace('<button id="state">','<button id="state">').replace('<div id="resolution">','<div id="resolution"><button id="layer">Relief</button>').replace('50 m contours','Sentinel-2 · 10 m').replace('id="outline" aria-pressed="true"','id="outline" title="50 m elevation contours" aria-pressed="false"').replace('Terrain · USGS / Mapzen · Map sources','Contains modified Copernicus Sentinel data 2025 · USGS / Mapzen · Sources')
save('map.html',s)
save('map.css',read('map.css')+"""
#resolution{pointer-events:auto}
#quality{display:block;margin-top:6px}
#layer{height:40px;width:100%;font-size:13px}
@media(max-width:740px){#resolution{padding:6px 9px;font-size:10px}#layer{height:42px}#card{bottom:43px}}
""")
save('atlas.html',read('atlas.html').replace('3D TERRAIN','3D SATELLITE').replace('Elevation · USGS / Mapzen','Contains modified Copernicus Sentinel data 2025'))
save('atlas.js',read('atlas.js').replace("forts[i].id+'.webp'", "forts[i].id+'-natural.webp'"))
save('index.html',read('index.html'))
save('assets/map/credits.txt',"""Contains modified Copernicus Sentinel data 2025
Scene S2B_43QCA_20251109_0_L2A, 9 November 2025, 05:43 UTC
The site uses its own natural-colour composite of red, green and blue surface reflectance observations at 10 m resolution. Measurements were reprojected onto local Web Mercator grids, tone mapped and draped over elevation data. Colours and shadows are enhanced. No structures were synthesized. The view is historical, not live.
https://registry.opendata.aws/sentinel-2-l2a-cogs/
https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_43QCA_20251109_0_L2A

"""+read('assets/map/credits.txt').replace('The terrain is an elevation visualization.', 'The optional shaded relief layer is an elevation visualization.'))
