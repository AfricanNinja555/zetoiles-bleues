"""Animation 3D originale du skieur Zétoiles bleues.
Blender 4.3 : blender -b -t 8 -P production/skieur_animation.py -- --preview
Pour les images finales remplacer --preview par --render. Encodage FFmpeg séparé.
"""
import bpy, math, random, sys, os
from mathutils import Vector, Quaternion, Euler, noise

args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
preview="--preview" in args
out=os.environ.get("ZETA_RENDER_DIR","/tmp/zeta-render")
os.makedirs(out,exist_ok=True)
random.seed(47)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine="CYCLES"
scene.cycles.device="CPU"
scene.cycles.samples=12 if preview else 24
scene.cycles.use_denoising=False
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.render.resolution_x=1280
scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.render.image_settings.color_mode="RGB"
scene.render.film_transparent=False
scene.render.fps=12
scene.frame_start=1
scene.frame_end=72
scene.view_settings.view_transform="AgX"
try: scene.view_settings.look="AgX - Medium High Contrast"
except: pass
scene.render.image_settings.color_depth="8"
scene.world.use_nodes=True
world=scene.world.node_tree
world.nodes.clear()
def node(tree, typ): return tree.nodes.new(typ)
def link(tree,a,b): tree.links.new(a,b)
wo=node(world,"ShaderNodeOutputWorld")
bg=node(world,"ShaderNodeBackground")
bg.inputs["Strength"].default_value=.85
tex=node(world,"ShaderNodeTexCoord")
sep=node(world,"ShaderNodeSeparateXYZ")
link(world,tex.outputs["Normal"],sep.inputs[0])
r=node(world,"ShaderNodeValToRGB")
r.color_ramp.elements[0].position=.0
r.color_ramp.elements[0].color=(.50,.72,.95,1)
r.color_ramp.elements[1].position=.75
r.color_ramp.elements[1].color=(.055,.23,.54,1)
link(world,sep.outputs["Z"],r.inputs[0])
link(world,r.outputs[0],bg.inputs["Color"])
link(world,bg.outputs[0],wo.inputs["Surface"])
# Le ciel visible conserve un dégradé azur indépendamment de l’éclairage diffus.
ray=node(world,"ShaderNodeLightPath")
zflip=node(world,"ShaderNodeMath");zflip.operation="MULTIPLY";zflip.inputs[1].default_value=-1
link(world,sep.outputs["Z"],zflip.inputs[0])
skycol=node(world,"ShaderNodeValToRGB")
skycol.color_ramp.elements[0].position=.0
skycol.color_ramp.elements[0].color=(.42,.70,1.0,1)
skycol.color_ramp.elements[1].position=.65
skycol.color_ramp.elements[1].color=(.025,.19,.56,1)
link(world,zflip.outputs[0],skycol.inputs[0])
skybg=node(world,"ShaderNodeBackground");skybg.inputs["Strength"].default_value=.85
link(world,skycol.outputs[0],skybg.inputs["Color"])
mix=node(world,"ShaderNodeMixShader")
link(world,ray.outputs["Is Camera Ray"],mix.inputs[0])
link(world,bg.outputs[0],mix.inputs[1]);link(world,skybg.outputs[0],mix.inputs[2])
link(world,mix.outputs[0],wo.inputs["Surface"])

def mat(name,col,rough=.5,metal=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*col,1)
    m.use_nodes=True;p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value=(*col,1)
    p.inputs["Roughness"].default_value=rough
    p.inputs["Metallic"].default_value=metal
    return m
snow=mat("Neige cristalline",(.79,.88,.97),.69)
nt=snow.node_tree;p=nt.nodes.get("Principled BSDF")
n=node(nt,"ShaderNodeTexNoise");n.inputs["Scale"].default_value=31;n.inputs["Detail"].default_value=3
position=node(nt,"ShaderNodeNewGeometry");link(nt,position.outputs["Position"],n.inputs["Vector"])
b=node(nt,"ShaderNodeBump");b.inputs["Strength"].default_value=.22;b.inputs["Distance"].default_value=.032
link(nt,n.outputs["Fac"],b.inputs["Height"]);link(nt,b.outputs["Normal"],p.inputs["Normal"])
powder=mat("Poudre en mouvement",(.83,.93,1),.6)
trackmat=mat("Neige compactée",(.54,.70,.84),.76)
rock=mat("Roche alpine et neige",(.46,.59,.71),.8)
nt=rock.node_tree;p=nt.nodes.get("Principled BSDF")
geo=node(nt,"ShaderNodeNewGeometry");sp=node(nt,"ShaderNodeSeparateXYZ");link(nt,geo.outputs["Normal"],sp.inputs[0])
r=node(nt,"ShaderNodeValToRGB")
r.color_ramp.elements[0].position=.52;r.color_ramp.elements[0].color=(.12,.19,.27,1)
r.color_ramp.elements[1].position=.82;r.color_ramp.elements[1].color=(.84,.91,.98,1)
link(nt,sp.outputs["Z"],r.inputs[0]);link(nt,r.outputs[0],p.inputs["Base Color"])
pine=mat("Aiguilles de sapin",(.035,.14,.12),.86)
pine2=mat("Branches bleutées",(.045,.19,.17),.82)
blue=mat("Veste bleu Zétoile",(.018,.19,.68),.36)
lightblue=mat("Panneaux bleu glacier",(.025,.48,.89),.37)
navy=mat("Pantalon marine",(.018,.049,.16),.52)
yellow=mat("Liserés jaunes",(.98,.65,.045),.36)
dark=mat("Caoutchouc graphite",(.018,.026,.043),.43)
metal=mat("Métal brossé",(.38,.47,.59),.28,.78)
lens=mat("Visière irisée",(.035,.37,.57),.13,.77)
skin=mat("Peau",(.58,.29,.15),.53)
lip=mat("Sourire",(.20,.055,.036),.6)
badge=mat("Étoile bleue",(.02,.35,1),.32,.15)
tracktrim=mat("Bord de ski",(.14,.28,.40),.28,.55)

def obj(name,data=None,parent=None):
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o)
    if parent:o.parent=parent
    return o
def mesh(name,verts,faces,material, parent=None, smooth=True):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    if material:m.materials.append(material)
    if smooth:
        for f in m.polygons:f.use_smooth=True
    return obj(name,m,parent)
def sphere(name,location,scale,material,parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18)
    o=bpy.context.object;o.name=name;o.parent=parent;o.location=location;o.scale=scale
    o.data.materials.append(material)
    for f in o.data.polygons:f.use_smooth=True
    return o
def cone(name,material,parent=None,ratio=.82):
    bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=1,radius2=ratio,depth=1)
    o=bpy.context.object;o.name=name;o.parent=parent;o.data.materials.append(material)
    for f in o.data.polygons:f.use_smooth=True
    return o
def segment(o,a,b,radius):
    a=Vector(a);b=Vector(b);d=b-a
    o.location=(a+b)*.5
    o.rotation_mode="QUATERNION";o.rotation_quaternion=d.to_track_quat("Z","Y")
    o.scale=(radius,radius,d.length)
def tube(name,coords,radius,material,parent=None):
    c=bpy.data.curves.new(name,"CURVE");c.dimensions="3D";c.resolution_u=16;c.bevel_depth=radius;c.bevel_resolution=3
    s=c.splines.new("BEZIER");s.bezier_points.add(len(coords)-1)
    for pt,co in zip(s.bezier_points,coords):
        pt.co=co;pt.handle_left_type="AUTO";pt.handle_right_type="AUTO"
    c.materials.append(material);return obj(name,c,parent)
def star(name,center,rad,material,parent):
    x,y,z=center;v=[]
    for depth in (0,-.007):
        for i in range(10):
            a=math.pi/2+i*math.pi/5;rr=rad if i%2==0 else rad*.43
            v.append((x+rr*math.cos(a),y+depth,z+rr*math.sin(a)))
    f=[tuple(range(9,-1,-1)),tuple(range(10,20))]
    f += [(i,(i+1)%10,(i+1)%10+10,i+10) for i in range(10)]
    return mesh(name,v,f,material,parent,False)
def box(name,loc,scale,material,parent=None,bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=bpy.context.object;o.name=name;o.parent=parent;o.location=loc;o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(material)
    mod=o.modifiers.new("Bords arrondis","BEVEL");mod.width=bevel;mod.segments=3
    mod=o.modifiers.new("Normales","WEIGHTED_NORMAL")
    return o

def cloth(name, material, parent):
    m=bpy.data.meshes.new(name);m.materials.append(material)
    return obj(name,m,parent)

def shape_cloth(o, pts, radii):
    # Une surface continue suit les articulations, avec un profil textile arrondi.
    p=[Vector(x) for x in pts]
    ext=[p[0]+(p[0]-p[1]),*p,p[-1]+(p[-1]-p[-2])]
    centers=[];rs=[]
    for j in range(len(p)-1):
        a,b,c,d=ext[j:j+4]
        for k in range(7):
            u=k/7;u2=u*u;u3=u2*u
            centers.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u2+(-a+3*b-3*c+d)*u3))
            rs.append(radii[j]*(1-u)+radii[j+1]*u)
    centers.append(p[-1]);rs.append(radii[-1])
    v=[];f=[];sides=18
    for j,(center,radius) in enumerate(zip(centers,rs)):
        tangent=(centers[min(j+1,len(centers)-1)]-centers[max(0,j-1)]).normalized()
        axis=tangent.cross(Vector((1,0,0))).normalized()
        across=tangent.cross(axis).normalized()
        for k in range(sides):
            angle=2*math.pi*k/sides
            q=center+radius*(axis*math.cos(angle)+across*math.sin(angle))
            v.append(tuple(q))
    for j in range(len(centers)-1):
        for k in range(sides):
            a=j*sides+k;b=j*sides+(k+1)%sides
            f.append((a,b,b+sides,a+sides))
    m=o.data;m.clear_geometry();m.from_pydata(v,[],f);m.update()
    for poly in m.polygons:poly.use_smooth=True

# Neige lisse sur la piste, relief progressif sur les côtés.
def ground(x,y):
    side=max(0,abs(x)-12)
    fade=min(1,side/20);fade=fade*fade*(3-2*fade)
    und=noise.fractal(Vector((x*.055,y*.055,2.3)),1.0,2.1,3)
    return .16*y + min(12,side*.22)*fade + und*1.3*fade
verts=[];faces=[];nx=190;ny=235
for j in range(ny+1):
    y=-78+155*j/ny
    for i in range(nx+1):
        x=-62+124*i/nx;verts.append((x,y,ground(x,y)))
for j in range(ny):
    for i in range(nx):
        a=j*(nx+1)+i;faces.append((a,a+1,a+nx+2,a+nx+1))
terrain=mesh("Piste alpine",verts,faces,snow)

# Chaînes de montagnes, crêtes et parois sur les flancs.
def mountain(name,x0,x1,y0,y1,nx,ny,kind,seed):
    v=[];f=[]
    for j in range(ny+1):
        y=y0+(y1-y0)*j/ny
        for i in range(nx+1):
            x=x0+(x1-x0)*i/nx
            u=i/nx;w=j/ny
            edge=math.sin(math.pi*w)**.75 if kind=="back" else math.sin(math.pi*u)**.8
            rid=noise.ridged_multi_fractal(Vector((x*.036+seed,y*.036,seed*.21)),1.0,2.15,5,1.0,2.0)
            low=noise.fractal(Vector((x*.013,y*.013,seed)),1.0,2,3)
            z=-9+edge*(12+rid*16+low*9)+.09*y
            v.append((x,y,z))
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i
            if (i+j)%2:f.extend([(a,a+1,a+nx+1),(a+1,a+nx+2,a+nx+1)])
            else:f.extend([(a,a+1,a+nx+2),(a,a+nx+2,a+nx+1)])
    return mesh(name,v,f,rock,smooth=True)
mountain("Crêtes lointaines",-185,185,69,178,190,75,"back",4)
mountain("Chaîne arrière",-250,250,138,260,150,55,"back",11)
mountain("Versant ouest",-112,-48,-90,105,54,125,"side",8)
mountain("Versant est",48,112,-90,105,54,125,"side",15)

# Sapins enneigés avec géométrie partagée.
def tree_mesh(seed):
    rng=random.Random(seed);v=[];f=[];mi=[]
    def ring(z,rad,n,phase,noise_amt):
        ids=[]
        for k in range(n):
            a=phase+2*math.pi*k/n
            rr=rad*(1+rng.uniform(-noise_amt,noise_amt))
            ids.append(len(v));v.append((rr*math.cos(a),rr*math.sin(a),z+rng.uniform(-.07,.07)*rad))
        return ids
    def connect(a,b,matid):
        for k in range(len(a)):
            q=(k+1)%len(a);f.append((a[k],a[q],b[q],b[k]));mi.append(matid)
    a=ring(0,.11,9,0,0);b=ring(1.0,.08,9,0,0);connect(a,b,0)
    for level in range(5):
        z=.48+level*.51;rad=1.05-level*.15
        phase=rng.random()*6
        bottom=ring(z,rad,12,phase,.22)
        middle=ring(z+.22,rad*.66,12,phase,.15)
        top=ring(z+.85,rad*.045,12,phase,.05)
        connect(bottom,middle,1+level%2);connect(middle,top,1+level%2)
        sb=ring(z+.13,rad*.86,12,phase,.19)
        sm=ring(z+.30,rad*.58,12,phase,.12)
        st=ring(z+.86,rad*.04,12,phase,.02)
        connect(sb,sm,3);connect(sm,st,3)
    m=bpy.data.meshes.new("Sapin partagé");m.from_pydata(v,[],f);m.update()
    for ma in (dark,pine,pine2,snow):m.materials.append(ma)
    for p,idx in zip(m.polygons,mi):p.material_index=idx
    return m
trees=[tree_mesh(i+7) for i in range(3)]
for _ in range(430):
    x=random.choice((-1,1))*random.uniform(15,54);y=random.uniform(-72,72)
    if abs(x)<20 and random.random()<.65:continue
    o=obj("Sapin enneigé",random.choice(trees))
    o.location=(x,y,ground(x,y)-.12)
    s=random.uniform(.65,1.65);o.scale=(s,s,s*random.uniform(.9,1.23));o.rotation_euler[2]=random.random()*6.28
# Quelques jalons discrets hors du passage.
for y in range(-60,66,8):
    for side in (-1,1):
        x=side*12.7;z=ground(x,y)
        o=cone("Jalon",yellow,ratio=.85);segment(o,(x,y,z),(x,y,z+1.25),.025)
        sphere("Tête de jalon",(x,y,z+1.25),(.065,.065,.09),blue)

root=obj("Skieur · trajectoire")
chest=obj("Buste articulé",parent=root)
def jacket_body():
    v=[];f=[];n=40
    for z,rx,ry,cy in [(-.045,.23,.145,-.055),(-.025,.266,.17,-.065),(.02,.275,.182,-.067),
                        (.13,.268,.181,-.07),(.28,.29,.19,-.075),(.38,.285,.178,-.075),
                        (.44,.22,.15,-.085),(.47,.15,.13,-.09)]:
        for i in range(n):
            a=2*math.pi*i/n
            v.append((rx*math.cos(a),cy+ry*math.sin(a),z))
    for j in range(len(v)//n-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n;f.append((a,b,b+n,a+n))
    return mesh("Veste technique",v,f,blue,chest)
jacket_body()
sphere("Ourlet de veste",(0,-.065,-.022),(.264,.165,.045),navy,chest)
sphere("Col montant",(0,-.10,.47),(.19,.16,.12),lightblue,chest)
tube("Fermeture éclair",[(0,-.244,.02),(0,-.265,.23),(0,-.245,.43),(0,-.21,.53)],.012,yellow,chest)
for side in (-1,1):
    tube("Poche",[(side*.11,-.236,.11),(side*.19,-.215,.19)],.009,yellow,chest)
    tube("Épaule contrastée",[(side*.18,-.16,.46),(side*.26,-.10,.42),(side*.27,.02,.36)],.018,lightblue,chest)
star("Écusson blanc",(.155,-.23,.32),.078,snow,chest)
star("Petite étoile bleue",(.155,-.239,.32),.058,badge,chest)
head=obj("Tête",parent=chest);head.location=(0,-.16,.62)
sphere("Visage",(0,-.015,-.015),(.205,.195,.235),skin,head)
sphere("Nez",(0,-.206,-.045),(.054,.064,.057),skin,head)
tube("Sourire",[(-.062,-.193,-.115),(0,-.203,-.135),(.060,-.19,-.115)],.008,lip,head)
sphere("Casque de ski",(0,.007,.10),(.25,.25,.225),blue,head)
sphere("Bord du casque",(0,-.005,.028),(.252,.254,.073),dark,head)
for side in (-1,1):
    sphere("Protection d’oreille",(side*.22,.012,.008),(.057,.118,.145),navy,head)
    tube("Ligne casque",[(side*.08,-.21,.24),(side*.10,0,.313),(side*.08,.20,.21)],.012,yellow,head)
sphere("Monture lunettes",(0,-.176,.025),(.222,.092,.121),dark,head)
sphere("Écran lunettes",(0,-.237,.035),(.197,.058,.094),lens,head)
tube("Reflet lunettes",[(-.13,-.282,.065),(-.07,-.29,.085),(.015,-.29,.095)],.008,lightblue,head)

legs=[];arms=[];skis=[]
for side in (-1,1):
    leg=cloth("Pantalon articulé",navy,root)
    knee=sphere("Renfort de genou",(0,0,0),(.09,.036,.105),blue,root)
    legs.append((side,leg,knee))
    # Ski bombé, talon et chant métallique.
    v=[];f=[]
    sections=[(-.96,.025,.19),(-.91,.068,.14),(-.80,.081,.075),(-.58,.075,.045),(.0,.064,.042),(.58,.071,.047),(.77,.059,.067),(.80,.035,.075)]
    for y,w,z in sections:
        v.extend([(-w,y,z-.025),(w,y,z-.025),(w,y,z),(-w,y,z)])
    for i in range(len(sections)-1):
        for j in range(4):f.append((i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j))
    f.extend([(3,2,1,0),tuple(range((len(sections)-1)*4,len(sections)*4))])
    ski=mesh("Ski profilé",v,f,blue,root)
    ski.location.x=side*.205
    tube("Filet jaune ski",[(side*.205,-.87,.14),(side*.205,-.65,.055),(side*.205,.38,.055),(side*.205,.71,.075)],.018,yellow,root)
    box("Fixation",(side*.205,0,.10),(.13,.41,.095),dark,root,.022)
    box("Chaussure de ski",(side*.205,-.035,.195),(.17,.34,.19),dark,root,.044)
    for yy in (-.12,-.015):
        box("Boucle de chaussure",(side*.205,yy,.29),(.17,.035,.025),metal,root,.008)
    sleeve=cloth("Manche articulée",blue,root)
    hand=sphere("Moufle",(0,0,0),(.073,.092,.096),navy,root)
    thumb=sphere("Pouce",(0,0,0),(.038,.063,.050),navy,root)
    cuff=sphere("Poignet contrasté",(0,0,0),(.083,.084,.055),lightblue,root)
    pole=cone("Bâton de ski",metal,root,ratio=1)
    grip=cone("Poignée",dark,root,ratio=1)
    basket=sphere("Rondelle du bâton",(0,0,0),(.075,.075,.018),dark,root)
    arms.append((side,sleeve,hand,thumb,cuff,pole,grip,basket))

# Deux traces dans la neige, étendues derrière le skieur à chaque image.
tracks=[]
for side in (-1,1):
    m=bpy.data.meshes.new("Trace de ski")
    m.materials.append(trackmat);o=obj("Sillon",m);tracks.append((side,o))
# Poudre en particules réelles regroupées dans un seul maillage.
particles=[(random.random(),random.uniform(-1,1),random.uniform(.5,1.4),random.uniform(.012,.050)) for _ in range(650)]
pm=bpy.data.meshes.new("Poudre");pm.materials.append(powder);spray=obj("Poudre projetée",pm)

def light(name,typ,loc,energy,col,size=1,aim=(0,0,0)):
    d=bpy.data.lights.new(name,typ);d.energy=energy;d.color=col
    if typ=="SUN":d.angle=size
    if typ=="AREA":d.shape="DISK";d.size=size
    o=obj(name,d);o.location=loc;o.rotation_euler=(Vector(aim)-o.location).to_track_quat("-Z","Y").to_euler()
    return o
light("Soleil d’altitude","SUN",(-35,-15,55),2.6,(1,.86,.69),.08)
fill=light("Ciel diffus","AREA",(0,-10,17),1600,(.58,.76,1),16)
camdata=bpy.data.cameras.new("Caméra de suivi");cam=obj("Caméra de suivi",camdata);scene.camera=cam
camdata.lens=35;camdata.sensor_width=36
camdata.clip_end=500
scene.camera.data.dof.use_dof=False

A=4.2;K=.22;SLOPE=.16
def path(t):
    y=30-60*t;x=A*math.sin(K*y)
    yaw=math.atan(-A*K*math.cos(K*y))
    z=SLOPE*y
    q=Euler((math.atan(SLOPE*math.cos(yaw)),0,yaw),"XYZ").to_quaternion()
    return Vector((x,y,z)),q,yaw
def local_world(pos,q,v):return pos+q@Vector(v)
def update(t):
    pos,q,yaw=path(t);y=pos.y
    root.location=pos;root.rotation_mode="QUATERNION";root.rotation_quaternion=q
    bank=-.47*math.sin(K*y)
    flex=-.055*(.5+.5*math.cos(4*math.pi*t))
    chest.location=(bank*.14,.10,.88+flex)
    chest.rotation_euler=(.22+.035*math.cos(t*18),bank,0)
    head.rotation_euler=(-.12,0,-.10*math.cos(K*y))
    cq=chest.rotation_euler.to_quaternion()
    for side,leg,knee in legs:
        ankle=Vector((side*.205,.00,.255))
        hip=Vector((bank*.14+side*.135,.10,.88+flex))
        kn=Vector((side*.21+bank*.09,-.24-.045*math.cos(K*y),.57+flex*.5))
        shape_cloth(leg,[hip,hip.lerp(kn,.45),kn,kn.lerp(ankle,.52),ankle],[.12,.126,.112,.105,.088])
        knee.location=kn+Vector((0,-.095,0))
    for side,sleeve,hand,thumb,cuff,pole,grip,basket in arms:
        shoulder=chest.location+cq@Vector((side*.255,-.065,.37))
        el=Vector((side*.46+bank*.10,-.18+side*.065*math.sin(K*y),1.04+flex))
        ha=Vector((side*.59+bank*.10,-.40+side*.10*math.sin(K*y),1.01+flex))
        tip=Vector((side*.82,.56+side*.13*math.sin(K*y),.04))
        shape_cloth(sleeve,[shoulder,shoulder.lerp(el,.48),el,el.lerp(ha,.58),ha],[.10,.105,.09,.087,.067])
        hand.location=ha;thumb.location=ha+Vector((-side*.055,-.035,.006))
        cuff.location=ha.lerp(el,.23)
        segment(pole,ha,tip,.018)
        d=(tip-ha).normalized();segment(grip,ha-d*.07,ha+d*.12,.033)
        basket.location=tip-d*.08
    # Sillons continus de la partie déjà parcourue.
    for side,o in tracks:
        v=[];f=[]
        start=min(30,y+1.25)
        count=max(2,int((30-start)*8))
        for k in range(count):
            yy=start+(30-start)*k/(count-1);xx=A*math.sin(K*yy)
            dx=A*K*math.cos(K*yy)
            normal=Vector((1,-dx,0)).normalized()
            center=Vector((xx,yy,SLOPE*yy+.012))+normal*(side*.205)
            for s in (-1,1):
                p=center+normal*(s*.064);p.z=SLOPE*p.y+.013
                v.append(tuple(p))
        for k in range(count-1):f.append((2*k,2*k+1,2*k+3,2*k+2))
        m=o.data;m.clear_geometry();m.from_pydata(v,[],f);m.update()
    # Particules émises par les carres, avec gravité et décroissance.
    v=[];f=[]
    for phase,rnd,speed,radius in particles:
        age=((t*8*.95+phase)%1)*.52
        old=max(0,t-age/8);pp,qq,_=path(old)
        side=1 if rnd>=0 else -1
        origin=local_world(pp,qq,(side*.22,.12,.07))
        vel=qq@Vector((side*(.8+abs(rnd)*2.8)*speed,1.7*speed,2.0*speed))
        point=origin+vel*age+Vector((0,0,-4.9*age*age))
        if point.z<SLOPE*point.y+.02:continue
        rr=radius*(1-age/.52)*.85
        idx=len(v);x0,y0,z0=point
        v.extend([(x0+rr,y0,z0),(x0-rr,y0,z0),(x0,y0+rr,z0),(x0,y0-rr,z0),(x0,y0,z0+rr),(x0,y0,z0-rr)])
        f.extend(tuple(idx+j for j in face) for face in [(0,2,4),(2,1,4),(1,3,4),(3,0,4),(2,0,5),(1,2,5),(3,1,5),(0,3,5)])
    pm.clear_geometry();pm.from_pydata(v,[],f);pm.update()
    # Caméra stabilisée devant et légèrement sur le côté.
    orbit=.83*math.sin(t*math.pi*2-.55)
    distance=5.25+.35*math.cos(t*math.pi*2)
    cam.location=pos+Vector((math.sin(orbit)*distance,-math.cos(orbit)*distance,.62+.16*math.cos(t*math.pi*2)))
    target=pos+Vector((0,0,1.04))
    cam.rotation_euler=(target-cam.location).to_track_quat("-Z","Y").to_euler()
    fill.location=pos+Vector((0,-8,15))
    fill.rotation_euler=(pos-fill.location).to_track_quat("-Z","Y").to_euler()
    bpy.context.view_layer.update()
if preview:
    scene.render.resolution_percentage=55
    for frame in (1,19,37,55):
        update((frame-1)/71);scene.render.filepath=f"{out}/preview-{frame:03d}.png"
        bpy.ops.render.render(write_still=True)
elif "--render" in args:
    scene.render.image_settings.file_format="PNG"
    start=int(next((a.split("=")[1] for a in args if a.startswith("--start=")),"1"))
    end=int(next((a.split("=")[1] for a in args if a.startswith("--end=")),"72"))
    for frame in range(start,end+1):
        update((frame-1)/71)
        scene.render.filepath=f"{out}/frame-{frame:03d}.png"
        bpy.ops.render.render(write_still=True)
else:
    update(.25)
    bpy.ops.wm.save_as_mainfile(filepath=f"{out}/skieur.blend")
