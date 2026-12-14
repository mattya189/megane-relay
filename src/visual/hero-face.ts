import {Mesh, MeshStandardMaterial, SphereGeometry, type Texture} from 'three'

// Based on the sculpted Naganotama mesh. Position the eyes at y=.15 in head
// space and compensate for roll in the source portrait without baking 8 maps.
// Mesh dimensions follow the original head joint, not the camera.
export function makeFace(texture:Texture, xRadius:number, yRadius:number, zRadius:number) {
  const geo=new SphereGeometry(1,40,28)
  const {position}=geo.attributes
  const gaussian=(x:number,y:number,px:number,py:number,rx:number,ry:number)=>
    Math.exp(-(((x-px)/rx)**2+((y-py)/ry)**2))
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i)
    const nose=.17*gaussian(x,y,-.055,-.154,.166,.225)+.055*gaussian(x,y,-.03,.038,.12,.24)
    const cheek=.086*gaussian(Math.abs(x),y,.455,-.184,.28,.26)
    const brow=.048*gaussian(Math.abs(x),y,.416,.30,.23,.09)
    const mouth=.067*gaussian(x,y,-.026,-.50,.36,.14)
    const chin=.147*gaussian(x,y,.015,-.778,.44,.22)
    position.setXYZ(i,x*(1-.09*Math.max(-y,0)**2),y,z+Math.max(z,0)*(nose+cheek+mouth+chin+brow))
  }
  geo.computeVertexNormals()
  const material=new MeshStandardMaterial({roughness:.74,metalness:0})
  material.onBeforeCompile=shader=>{
    shader.uniforms.portrait={value:texture}
    shader.vertexShader='varying vec3 skull;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nskull=position;')
    shader.fragmentShader='varying vec3 skull; uniform sampler2D portrait;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=skull.xy;
      float temple=smoothstep(.27,.72,p.y);
      float sx=p.x<0. ? 419.+66.*p.x-temple*154. : 408.+67.*p.x;
      vec2 pixel=vec2(495.+sx*p.x,790.-580.*p.y-53.*p.x);
      vec2 ref=vec2(max(243.,pixel.x)/1152.,1.-pixel.y/1536.);
      vec3 sampleRGB=texture2D(portrait,ref).rgb;
      // Wrap the near temple around the head. The lens in the photograph
      // ends against a cutout; close the rim where the side view begins.
      float q=abs(p.y-.136);
      float lens=1.-smoothstep(.174,.222,q);
      float boundary=p.x+.769-1.4*q*q;
      float shadow=1.-smoothstep(-.025,.00,boundary);
      float joint=1.-smoothstep(.019,.043,abs(boundary));
      float bar=(1.-smoothstep(.018,.042,abs(p.y-.246)))*(1.-smoothstep(-.786,-.72,p.x));
      vec3 side=mix(vec3(.26,.116,.099),vec3(.184,.082,.057),smoothstep(.065,.32,p.y));
      sampleRGB=mix(sampleRGB,side,shadow*lens);
      sampleRGB=mix(sampleRGB,vec3(.012,.012,.02),max(joint*lens,bar));
      float edge=smoothstep(.065,.357,skull.z);
      // Reject only near-white paper around the silhouette, preserving teeth.
      float paper=smoothstep(.40,.71,min(min(sampleRGB.r,sampleRGB.g),sampleRGB.b));
      float silhouette=smoothstep(.39,.55,dot(p,p));
      edge*=1.-silhouette*paper;
      vec3 base=mix(vec3(.235,.113,.093),vec3(.011,.014,.021),
        smoothstep(-.16,.16,p.y+.14-.88*max(0.,skull.z)));
      diffuseColor.rgb*=mix(base,sampleRGB,edge);
      totalEmissiveRadiance+=sampleRGB*.14*edge;
    `)
  }
  const face=new Mesh(geo,material)
  face.name='RelayPortrait'
  face.scale.set(xRadius,yRadius,zRadius)
  face.castShadow=face.receiveShadow=true
  return face
}
