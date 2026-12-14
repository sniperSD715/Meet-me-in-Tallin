import bpy, math
# Superfície lisa, mantendo quinas vivas (asas, cauda).
for o in bpy.data.objects:
    if o.type != 'MESH':
        continue
    me = o.data
    for p in me.polygons:
        p.use_smooth = True
    if hasattr(me, 'use_auto_smooth'):
        me.use_auto_smooth = True
        me.auto_smooth_angle = math.radians(38)
# Materiais simples (o jogo troca pelo material com a pintura da Love Air).
colors = {
    'Body': ((0.96, 0.95, 0.93, 1), 0.35, 0.0),
    'EngineInterior': ((0.08, 0.09, 0.12, 1), 0.6, 0.0),
    'EngineShiny': ((0.75, 0.77, 0.8, 1), 0.3, 0.8),
    'Hub': ((0.6, 0.62, 0.66, 1), 0.4, 0.6),
    'Tyre': ((0.05, 0.05, 0.06, 1), 0.85, 0.0),
    'Misc': ((0.82, 0.84, 0.87, 1), 0.5, 0.2),
}
for m in bpy.data.materials:
    c, r, mt = colors.get(m.name, ((0.8, 0.8, 0.8, 1), 0.5, 0))
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = r
    b.inputs['Metallic'].default_value = mt
    nt.links.new(b.outputs[0], out.inputs[0])
bpy.ops.export_scene.gltf(
    filepath='jet.glb', export_format='GLB', export_yup=True, export_apply=True,
    export_texcoords=False, export_normals=True, export_materials='EXPORT',
    export_animations=False, export_cameras=False, export_lights=False,
)
print('EXPORTED')
