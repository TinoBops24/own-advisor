"""Build the Glasshouse balance in Blender 4.5.
Run blender -b -t 2 --python frontend/art/build-balance.py from the repository root.
The GLB contains the fixed stand and independent named Beam, BuyPan, and RentPan pivots.
"""
from math import sin, cos, tau, pi
from pathlib import Path
import random
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
root = Path(__file__).resolve().parents[1]
random.seed(26)


def material(name, color, metal=0, rough=.45, emission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return mat


brass = material("Satin champagne", (.41, .245, .115), .98, .29)
beam_finish = material("Brushed beam face", (.39, .228, .095), .96, .44)
polish = material("Polished champagne", (.60, .367, .155), 1, .20)
dark = material("Axle recess", (.063, .044, .026), .85, .28)
stone = material("Forest stone", (.014, .052, .039), .21, .25)
jewel = material("Forest jewel", (.02, .12, .078), .47, .18)
oak = [material(f"Oak {i}", (.41 + i * .025, .32 + i * .013, .21 + i * .011)) for i in range(5)]
roof = material("Standing seam forest zinc", (.065, .107, .092), .57, .32)
edge = material("Burnished roof seams", (.135, .19, .155), .49, .37)
glass = material("Warm interior glass", (.65, .48, .28), 0, .18, .025)
window = glass.node_tree.nodes.get("Principled BSDF")
window.inputs["Coat Weight"].default_value = .55
window.inputs["Transmission Weight"].default_value = .81
window.inputs["IOR"].default_value = 1.42
window.inputs["Alpha"].default_value = 1.0
trim = material("Window frames", (.045, .033, .021), .28, .4)
linen = material("Interior limestone", (.6, .51, .34), 0, .65)
lamp = material("Interior lamps", (.94, .62, .28), 0, .32, 2.1)
foliage = [material(f"Foliage {i}", (.042+i*.011, .078+i*.014, .022+i*.005), 0, .88) for i in range(4)]
ground = material("Garden soil", (.088, .072, .04), 0, .85)
ticks = material("Dial batons", (.41, .53, .48), .28, .36, .2)
mint = material("Dial midpoint", (.044, .73, .43), .2, .36, .25)


def empty(name, xyz, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = xyz
    return obj


def finish(obj, name, mat, xyz, parent=None, bevel=0, smooth=False):
    obj.name = name
    obj.parent = parent
    obj.location = xyz
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = smooth
    if bevel:
        mod = obj.modifiers.new("Machined edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        mod = obj.modifiers.new("Weighted face normals", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
    return obj


def mesh(name, verts, faces, mat, xyz=(0, 0, 0), parent=None, bevel=0, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return finish(obj, name, mat, xyz, parent, bevel, smooth)


def box(name, xyz, dims, mat, parent=None, bevel=.004):
    x, y, z = (d/2 for d in dims)
    verts = [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    faces = [(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
    return mesh(name, verts, faces, mat, xyz, parent, bevel)


def prism(name, outline, thick, mat, xyz=(0,0,0), parent=None, bevel=.006):
    n = len(outline)
    verts = [(x,y,z) for y in (thick/2,-thick/2) for x,z in outline]
    faces = [tuple(range(n-1,-1,-1)), tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return mesh(name, verts, faces, mat, xyz, parent, bevel)


def lathe(name, profile, mat, xyz=(0,0,0), parent=None, sides=72):
    verts = [(max(r,.00005)*cos(tau*i/sides), max(r,.00005)*sin(tau*i/sides), z)
             for r,z in profile for i in range(sides)]
    faces = [(j*sides+i,j*sides+(i+1)%sides,(j+1)*sides+(i+1)%sides,(j+1)*sides+i)
             for j in range(len(profile)-1) for i in range(sides)]
    obj = mesh(name, verts, faces, mat, xyz, parent, smooth=True)
    uv = obj.data.uv_layers.new()
    for face in obj.data.polygons:
        ring, i = divmod(face.index, sides)
        for loop, u, v in zip(face.loop_indices, (i,i+1,i+1,i), (ring,ring,ring+1,ring+1)):
            if mat == stone and profile[ring][1] == profile[ring+1][1]:
                x, y, _ = verts[obj.data.loops[loop].vertex_index]
                uv.data[loop].uv = (.5+x/1.86, .5+y/1.86)
            else:
                uv.data[loop].uv = (u/sides, v/(len(profile)-1))
    return obj


def ring(name, xyz, major, minor, mat, parent=None, rotation=(0,0,0), sides=24):
    bpy.ops.mesh.primitive_torus_add(major_segments=sides, minor_segments=8, major_radius=major, minor_radius=minor)
    obj = finish(bpy.context.object, name, mat, xyz, parent, smooth=True)
    obj.rotation_euler = rotation
    return obj


def line_between(name, a, b, radius, mat, parent=None, sides=12):
    start, end = Vector(a), Vector(b)
    delta = end-start
    obj = lathe(name, [(0,0),(radius,0),(radius,delta.length),(0,delta.length)], mat, start, parent, sides)
    obj.rotation_euler = delta.to_track_quat("Z","Y").to_euler()
    return obj


def chain(name, a, b, parent):
    start, end = Vector(a), Vector(b)
    direction = (end-start).normalized()
    normal = direction.cross(Vector((0,1,0))).normalized()
    other = direction.cross(normal)
    count = round((end-start).length/.032)
    verts, faces = [], []
    for i in range(count + 1):
        side = normal if i % 2 == 0 else other
        depth = direction.cross(side)
        center = start.lerp(end, i/count)
        offset = len(verts)
        for j in range(12):
            angle = tau*j/12
            radial = direction*cos(angle) + side*sin(angle)
            point = center + direction*(.020*cos(angle)) + side*(.0105*sin(angle))
            for k in range(5):
                tube = tau*k/5
                verts.append(tuple(point + .0031*(radial*cos(tube)+depth*sin(tube))))
        for j in range(12):
            for k in range(5):
                nxt, next_k = (j+1)%12, (k+1)%5
                faces.append(tuple(offset+j2*5+k2 for j2,k2 in ((j,k),(nxt,k),(nxt,next_k),(j,next_k))))
    return mesh(name, verts, faces, polish, parent=parent, smooth=True)


# Polished stone with a photo texture authored from the generated studio stone.
texture_path = root / "public/images/glasshouse/results-stone.jpg"
shader = stone.node_tree.nodes.get("Principled BSDF")
if texture_path.exists():
    tex = stone.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(texture_path))
    stone.node_tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])

lathe("Beveled forest plinth", [(0,0),(.86,0),(.91,.025),(.925,.055),(.925,.15),(.91,.18),(.87,.2),(0,.2)], stone)
ring("Plinth machined seam", (0,0,.165), .913,.008, dark, sides=72)
lathe("Foot and concentric steps", [(0,.2),(.46,.2),(.48,.22),(.48,.25),(.46,.27),(.39,.27),(.38,.29),
      (.38,.31),(.335,.33),(.32,.36),(.26,.37),(.20,.43),(0,.44)], brass)
ring("Foot polished rim", (0,0,.254),.465,.012,polish,sides=72)
lathe("Turned champagne column", [(0,.38),(.23,.38),(.215,.45),(.17,.51),(.127,.60),(.102,.72),(.071,1.05),
      (.062,1.53),(.07,1.92),(.095,2.19),(.10,2.45),(.12,2.62),(.127,2.7),(.097,2.76),(.097,2.91),(0,2.91)], brass)
for z, r in ((.46,.21),(.69,.105),(2.24,.098),(2.56,.118),(2.72,.13)):
    ring("Turned collar", (0,0,z),r,.012,polish,sides=48)

pivot_height = 2.76
axle = empty("Fixed axle", (0,-.125,pivot_height))
axle.rotation_euler.x = pi/2
lathe("Axle cover", [(0,0),(.195,0),(.218,.027),(.218,.073),(.197,.10),(.177,.11),(0,.11)], brass, parent=axle)
ring("Bearing bezel", (0,0,.114),.161,.009,polish,axle,sides=48)
lathe("Jewel setting", [(0,.108),(.074,.108),(.068,.132),(.048,.141),(0,.141)], dark, parent=axle)
lathe("Forest jewel bearing", [(0,.139),(.043,.139),(.042,.15),(.023,.164),(0,.168)], jewel, parent=axle, sides=32)
for side in (-1,1):
    box("Axle screw slot", (side*.106,0,.114),(.027,.004,.003),dark,axle)

beam = empty("Beam", (0,0,pivot_height))
prism("Balanced tapered beam", [(-1.72,-.019),(-.2,-.088),(.2,-.088),(1.72,-.019),(1.72,.025),(.2,.102),(-.2,.102),(-1.72,.025)], .104, beam_finish, parent=beam, bevel=.014)
for side in (-1,1):
    line_between("Beam chamfer highlight",(side*.17,-.045,.09),(side*1.68,-.045,.023),.008,polish,beam)
    tip = empty("End pin", (side*1.72,0,0), beam)
    tip.rotation_euler.x = pi/2
    lathe("Hanging pivot pin", [(0,-.06),(.075,-.06),(.088,-.04),(.088,.04),(.07,.067),(0,.067)], polish, parent=tip, sides=32)
prism("Tapered dial needle", [(-.024,.09),(.024,.09),(.015,.65),(0,.99),(-.015,.65)],.018,polish,(0,.045,0),beam,bevel=.004)
for i in range(-36,36):
    a, b = i*pi/180, (i+1)*pi/180
    line_between("Dial perimeter",(sin(a)*1.111,.055,pivot_height+cos(a)*1.111),
                 (sin(b)*1.111,.055,pivot_height+cos(b)*1.111),.0027,ticks,sides=5)
for i in range(-12,13):
    a = i*pi/60
    inner = 1.02 if i%4 == 0 else 1.055
    line_between("Dial baton",(sin(a)*inner,.055,pivot_height+cos(a)*inner),
                 (sin(a)*1.108,.055,pivot_height+cos(a)*1.108),.0045,mint if i==0 else ticks,sides=6)
for side in (-1,1):
    pan = empty("BuyPan" if side == -1 else "RentPan", (side*1.72,0,0), beam)
    ring("Suspension eye", (0,0,-.064),.043,.008,polish,pan,(pi/2,0,0))
    for a in (pi/6,5*pi/6,3*pi/2):
        end = (.61*cos(a), .61*sin(a), -1.12)
        chain("Interlocking chain", (0,0,-.085), end, pan)
        ring("Pan shackle",end,.022,.005,polish,pan,(pi/2,0,a))
    lathe("Spun brass dish", [(0,-.095),(.28,-.095),(.42,-.076),(.54,-.043),(.62,.005),
          (.635,.023),(.63,.033),(.613,.031),(.59,.009),(.51,-.028),(.41,-.052),(.26,-.068),(0,-.068)],
          brass,(0,0,-1.145),pan)
    ring("Dish polished lip", (0,0,-1.117),.626,.007,polish,pan,sides=72)

buy = bpy.data.objects["BuyPan"]
garden = empty("Architecture and landscape", (0,0,-1.19), buy)
garden.rotation_euler.z = -.37
garden.scale = (1.14, 1.14, 1.14)
lathe("Garden stone raft", [(0,0),(.48,0),(.51,.015),(.49,.045),(0,.045)], ground, parent=garden)
home = empty("Architectural miniature",(-.025,.02,.037),garden)
box("Limestone cut foundation",(0,0,.018),(.69,.56,.038),linen,home)
box("Limestone steps",(.16,-.32,.020),(.28,.12,.037),linen,home)
box("Limestone threshold",(.16,-.281,.05),(.25,.07,.025),linen,home)
box("Oak rear wall",(0,.252,.223),(.63,.038,.43),oak[2],home)
box("Interior floor",(0,0,.044),(.62,.5,.025),oak[3],home)
for i in range(25):
    y = -.251+i*.0208
    box("Oak side boards",(-.319,y,.241),(.024,.0203,.41),random.choice(oak),home,.0009)
    if i > 8:
        box("Oak side boards",(.319,y,.241),(.024,.0203,.41),random.choice(oak),home,.001)
for i in range(8):
    x=-.311+i*.029
    box("Vertical entry cladding",(x,-.258,.236),(.0285,.026,.4),random.choice(oak),home,.001)
for side in (-1,1):
    x=side*.175
    roof_sheet=box("Folded zinc roof",(x,0,.55),(.41,.63,.024),roof,home,.003)
    roof_sheet.rotation_euler.y=side*.55
    for j in range(-7,8):
        seam=box("Standing seam",(x,j*.039,.564),(.405,.004,.009),edge,home,.001)
        seam.rotation_euler.y=side*.55
line_between("Folded ridge cap",(0,-.317,.667),(0,.317,.667),.009,edge,home)
prism("Rear oak gable",[(-.326,.43),(.326,.43),(0,.65)],.03,oak[1],(0,.247,0),home)
prism("Front oak gable",[(-.326,.43),(-.09,.43),(-.09,.595),(0,.65)],.021,oak[3],(0,-.259,0),home)
prism("Gable glazing",[(-.09,.422),(.312,.422),(0,.641),(-.09,.584)],.012,glass,(0,-.261,0),home,.001)
box("Tall window glazing",(.112,-.263,.247),(.397,.012,.383),glass,home,.001)
box("Return window glazing",(.32,-.17,.25),(.012,.155,.365),glass,home,.001)
for x in (-.09,.033,.17,.31):
    top = .638-abs(x)*.65
    box("Bronze mullion",(x,-.273,(.057+top)/2),(.009,.012,top-.057),trim,home,.001)
for z in (.056,.19,.425):
    box("Bronze transom",(.113,-.275,z),(.412,.012,.01),trim,home,.001)
for side in (-1,1):
    line_between("Deep oak fascia",(0,-.324,.656),(side*.342,-.324,.447),.012,oak[4],home)
box("Door recess",(-.197,-.272,.196),(.124,.01,.282),trim,home)
box("Oak door",(-.195,-.279,.195),(.108,.01,.268),oak[1],home)
box("Door pull",(-.16,-.289,.197),(.004,.008,.059),polish,home)
box("Cabinet",(-.02,.18,.13),(.32,.09,.16),oak[2],home)
box("Living room settee",(.13,.07,.097),(.28,.13,.09),linen,home)
box("Sofa back",(.13,.115,.146),(.29,.035,.1),linen,home)
for x in (.02,.12,.22):
    box("Cushions",(x,.067,.15),(.069,.057,.046),oak[4],home,.012)
line_between("Pendant stems",(.18,.02,.47),(.18,.02,.55),.003,trim,home)
lathe("Pendant light", [(0,0),(.037,0),(.036,.013),(.020,.03),(0,.03)],lamp,(.18,.02,.465),home,16)
box("Interior bounce card",(.11,.23,.29),(.28,.008,.29),oak[4],home)

for x,y in ((-.37,.04),(-.34,-.22),(.38,-.07),(.31,-.26),(-.09,-.39),(.41,.13)):
    tall = .18 if x < -.35 or x > .4 else .065
    if tall>.1:
        line_between("Miniature trunk",(x,y,0),(x+.014,y,tall),.009,trim,garden)
    for i in range(13):
        a = random.uniform(0,tau)
        r = random.uniform(.006,.063)
        xyz=(x+r*cos(a),y+r*sin(a),tall+random.uniform(-.035,.055))
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=random.uniform(.017,.036))
        obj=finish(bpy.context.object,"Landscape canopy",random.choice(foliage),xyz,garden,smooth=True)
        obj.scale=(1.35,1.1,.87)

rent = bpy.data.objects["RentPan"]
key_silver = material("Satin silver key", (.35, .48, .57), .72, .38)
key_edge = material("Polished silver edge", (.56, .68, .75), .78, .28)
key=empty("Silver key",(.04,-.055,-1.153),rent)
key.rotation_euler.z=.26
ring("Beveled key bow",(.235,0,.045),.126,.037,key_silver,key,sides=64)
ring("Bow chamfer",(.235,0,.065),.126,.011,key_edge,key,sides=64)
box("Key collar",(.103,0,.044),(.126,.116,.054),key_edge,key,.021)
box("Key blade",(-.115,0,.038),(.40,.078,.045),key_silver,key,.011)
box("Milled channel",(-.116,0,.061),(.35,.016,.003),dark,key,.001)
box("Key spine chamfer",(-.115,.029,.059),(.38,.008,.005),key_edge,key,.002)
for i,length in enumerate((.085,.06,.092)):
    box("Cut lock tooth",(-.285+i*.051,-length/2,.036),(.037,length,.041),key_silver,key,.006)

# Bake bevels, then merge surfaces per material and rigid body to keep draw calls low.
bpy.ops.object.select_all(action="DESELECT")
geometry = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
for obj in geometry:
    obj.select_set(True)
bpy.context.view_layer.objects.active = geometry[0]
bpy.ops.object.convert(target="MESH")
bpy.ops.object.select_all(action="DESELECT")

bodies = {beam, buy, rent}
interior_light = empty("Interior light", (.10,-.03,.34), home)
bpy.context.view_layer.update()
light_transform = interior_light.matrix_world.copy()
interior_light.parent = buy
interior_light.matrix_world = light_transform
batches = {}
for obj in [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]:
    anchor = obj.parent
    while anchor and anchor not in bodies:
        anchor = anchor.parent
    world = obj.matrix_world.copy()
    obj.parent = anchor
    obj.matrix_world = world
    batches.setdefault((anchor, obj.data.materials[0]), []).append(obj)
bpy.context.view_layer.update()

for (anchor, mat), objects in batches.items():
    for obj in objects:
        obj.select_set(True)
    active = objects[0]
    bpy.context.view_layer.objects.active = active
    if len(objects) > 1:
        bpy.ops.object.join()
    active.name = mat.name if anchor is None else f"{anchor.name} {mat.name}"
    active.select_set(False)
for obj in list(bpy.context.scene.objects):
    if obj.type == "EMPTY" and obj not in bodies and obj != interior_light:
        bpy.data.objects.remove(obj, do_unlink=True)

# Bake local occlusion on each rigid part so the contact detail follows the moving pans.
# Treat the glass as open when tracing light into the interior.
for anchor in (None, buy, rent):
    parts = [obj for obj in bpy.context.scene.objects if obj.type == "MESH" and obj.parent == anchor]
    positions, polygons = [], []
    for obj in parts:
        if obj.data.materials[0] == glass:
            continue
        offset = len(positions)
        positions.extend(obj.matrix_world @ vertex.co for vertex in obj.data.vertices)
        polygons.extend(tuple(i+offset for i in poly.vertices) for poly in obj.data.polygons)
    tree = BVHTree.FromPolygons(positions, polygons)
    for obj in parts:
        if obj.data.materials[0] in (glass, lamp) or "Polished champagne" in obj.name:
            continue
        normal_matrix = obj.matrix_world.to_3x3().inverted().transposed()
        colors = obj.data.color_attributes.new(name="Local occlusion", type="BYTE_COLOR", domain="POINT")
        for vertex in obj.data.vertices:
            normal = (normal_matrix @ vertex.normal).normalized()
            if normal.length < .5:
                colors.data[vertex.index].color = (1,1,1,1)
                continue
            tangent = normal.orthogonal().normalized()
            bitangent = normal.cross(tangent)
            point = obj.matrix_world @ vertex.co + normal*.002
            reach = .14
            occlusion = 0
            for sample in range(6):
                angle = sample*tau/6
                ray = normal*.58 + .8146*(tangent*cos(angle)+bitangent*sin(angle))
                hit = tree.ray_cast(point, ray, reach)[3]
                if hit is not None and hit > .001:
                    occlusion += (1-hit/reach)**2
            shade = 1-.27*occlusion/6
            colors.data[vertex.index].color = (shade,shade,shade,1)
        obj.data.color_attributes.active_color = colors

out=root/"public/images/glasshouse/results-balance.glb"
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_apply=True, export_yup=True, export_vertex_color="ACTIVE",
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
print(f"Exported {out}")
