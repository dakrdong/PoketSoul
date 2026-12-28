"""Blender background: compress the supplied static shell form. Preserve its UV seams."""
import bpy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'models/blastoise-gmax.glb'),import_pack_images=False)
obj=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
mat=obj.data.materials[0]
tree=mat.node_tree
color=next(n.image for n in tree.nodes if n.type=='TEX_IMAGE' and 'basecolor' in n.image.name.lower())
color.scale(1024,1024)
tree.nodes.clear()
output=tree.nodes.new('ShaderNodeOutputMaterial')
bsdf=tree.nodes.new('ShaderNodeBsdfPrincipled')
tex=tree.nodes.new('ShaderNodeTexImage')
tex.image=color
tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
tree.links.new(bsdf.outputs[0],output.inputs[0])
if obj.data.has_custom_normals:
    bpy.ops.mesh.customdata_custom_splitnormals_clear()
mod=obj.modifiers.new(name='Game',type='DECIMATE')
mod.ratio=38000/len(obj.data.polygons)
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()
print('game triangles',len(obj.data.polygons),flush=True)
bpy.ops.export_scene.gltf(filepath=str(root/'models/blastoise-gmax-game.glb'),export_format='GLB',
                          export_image_format='JPEG',export_jpeg_quality=90,export_animations=False)
