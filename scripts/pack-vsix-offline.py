"""Create a provisional VSIX (OPC ZIP) without vsce. For local evaluation only.
The supported public release path remains Microsoft vsce; this does not sign,
validate marketplace metadata, or test a VS Code installation.
"""
from pathlib import Path
import json, zipfile, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parent.parent
ext=root/'extensions/vscode'
pkg=json.loads((ext/'package.json').read_text())
out=root/f"{pkg['name']}-{pkg['version']}-local.vsix"
vsx='http://schemas.microsoft.com/developer/vsx-schema/2011'
ET.register_namespace('',vsx)
def q(n):return '{'+vsx+'}'+n
manifest=ET.Element(q('PackageManifest'),Version='2.0.0')
metadata=ET.SubElement(manifest,q('Metadata'))
ET.SubElement(metadata,q('Identity'),Id=pkg['name'],Version=pkg['version'],Language='en-US',Publisher=pkg['publisher'])
ET.SubElement(metadata,q('DisplayName')).text=pkg['displayName']
ET.SubElement(metadata,q('Description'),{'xml:space':'preserve'}).text=pkg['description']
ET.SubElement(metadata,q('Categories')).text=','.join(pkg['categories'])
ET.SubElement(metadata,q('Tags')).text='nth,language,intent'
props=ET.SubElement(metadata,q('Properties'))
for k,v in [('Microsoft.VisualStudio.Code.Engine',pkg['engines']['vscode']),('Microsoft.VisualStudio.Code.ExtensionDependencies',''),('Microsoft.VisualStudio.Code.ExtensionPack','')]:ET.SubElement(props,q('Property'),Id=k,Value=v)
inst=ET.SubElement(manifest,q('Installation'));ET.SubElement(inst,q('InstallationTarget'),Id='Microsoft.VisualStudio.Code')
ET.SubElement(manifest,q('Dependencies'))
assets=ET.SubElement(manifest,q('Assets'))
for kind,filename in [('Microsoft.VisualStudio.Code.Manifest','package.json'),('Microsoft.VisualStudio.Services.Content.Details','README.md')]:ET.SubElement(assets,q('Asset'),Type=kind,Path='extension/'+filename,Addressable='true')
ctns='http://schemas.openxmlformats.org/package/2006/content-types'
ct=ET.Element('Types',xmlns=ctns)
for suffix,content in [('json','application/json'),('js','application/javascript'),('md','text/markdown'),('vsixmanifest','text/xml'),('xml','text/xml')]:ET.SubElement(ct,'Default',Extension=suffix,ContentType=content)
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
 z.writestr('extension.vsixmanifest',ET.tostring(manifest,encoding='utf-8',xml_declaration=True));z.writestr('[Content_Types].xml',ET.tostring(ct,encoding='utf-8',xml_declaration=True))
 for f in sorted(ext.rglob('*')):
  if not f.is_file():continue
  r=f.relative_to(ext)
  if r.parts[0] in ('test','node_modules') or f.name.startswith('.') or f.suffix=='.vsix':continue
  z.write(f,'extension/'+r.as_posix())
with zipfile.ZipFile(out) as z:
 assert z.testzip() is None
 m=ET.fromstring(z.read('extension.vsixmanifest'));ET.fromstring(z.read('[Content_Types].xml'))
 assert m.find('.//'+q('Identity')).get('Id')==pkg['name']
 assert json.loads(z.read('extension/package.json'))==pkg
 for f in ['extension/extension.js','extension/core/language.js','extension/core/project.js','extension/syntaxes/nth.tmLanguage.json','extension/language-configuration.json','extension/snippets/nth.json']:assert f in z.namelist()
 for asset in m.findall('.//'+q('Asset')):assert asset.get('Path') in z.namelist()
 print(f'PASS provisional VSIX archive: {len(z.namelist())} entries, manifest and assets validated: {out.name}')
