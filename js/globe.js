/*
 * Beyond Earth · orthographic globe renderer
 * Body IDs follow data.js. Raster textures and credits are in credits.txt.
 * Light, cloud shadows, atmosphere and ring shadows are illustrative.
 * The exported WebP posters use the same camera and material as the live view.
 */
const Globe = (() => {
  const maps = ['day5', 'moon', 'mars', 'jupiter', 'saturn', 'neptune', 'sun', 'mercury', 'venus', 'uranus']
  // Central longitude, latitude, rotation in image plane, direction of sunlight
  const view = [
    [-9, 25, 14, -0.94, 0.375, -0.24],
    [1, 8, 12, -0.97, 0.25, 0.24],
    [-53, 12, 16, -0.95, 0.36, 0.25],
    [-38, -15, 14, -0.85, 0.45, 0.37],
    [3, 20, 20, -0.94, 0.37, 0.31],
    [19, 2, -17, -0.78, 0.41, 0.13],
    [0, 0, 0, -0.8, 0.4, 0.4],
    [0, 0, 5, -0.88, 0.45, 0.25],
    [0, 0, -20, -0.86, 0.42, 0.31],
    [0, 0, 78, -0.92, 0.34, 0.36],
  ]
  const vertex = `#version 300 es
 out vec2 pos;
 void main(){
  pos=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  gl_Position=vec4(pos,0.,1.);
 }`
  const fragment = `#version 300 es
 precision highp float;
 in vec2 pos;
 out vec4 pixel;
 uniform sampler2D surface,city,cloud,rings;
 uniform vec3 camera,sun;
 uniform int body;
 uniform float space;
 const float pi=3.14159265359;
 mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 vec2 uv(vec3 p){
  p.xy=rotate(-camera.z)*p.xy;
  p.yz=rotate(-camera.y)*p.yz;
  return vec2(.5+(atan(p.x,p.z)+camera.x)/(2.*pi),.5-asin(clamp(p.y,-1.,1.))/pi);
 }
 // Explicit derivatives avoid an oblique, blurred seam at longitude 180.
 vec4 readMap(sampler2D tex,vec2 t){
  vec2 dx=dFdx(t), dy=dFdy(t);
  return textureGrad(tex,t,dx-round(dx),dy-round(dy));
 }
 vec4 ring(vec3 point){
   float u=(length(point)-1.12)/1.22;
   if(u<0. || u>1.)return vec4(0.);
   vec4 m=textureLod(rings,vec2(u,.5),0.);
   return vec4(m.rgb*vec3(1.59,1.52,1.44),m.a);
 }
 vec3 terrestrial(vec3 n,vec2 t,vec3 albedo,float L){
   float limb=1.-n.z;
   float light=smoothstep(-.15,.42,L);
   float shadow=readMap(cloud, t+vec2(-.0014,-.00095)).r;
   float clouds=mix(readMap(cloud,t).r,.8,1.-smoothstep(.0,.04,t.y));
   float sea=smoothstep(.03,.16,albedo.b-albedo.r);
   vec3 ocean=vec3(.024,.135,.27)+albedo*.18;
   vec3 land=albedo*vec3(.87,.86,.81)+vec3(.014,.04,.078);
   vec3 earth=mix(land,ocean,sea)*(1.-shadow*.47);
   vec3 halfV=normalize(sun+vec3(0.,0.,1.));
   float glitter=pow(max(0.,dot(halfV,n)),80.);
   earth+=sea*glitter*vec3(.92,.9,.82)*(.78-shadow*.65);
   vec3 vapor=mix(vec3(.48,.62,.78),vec3(1.2,1.18,1.15),smoothstep(.0,.8,clouds));
   earth=mix(earth,vapor,smoothstep(.04,.95,clouds));
   vec3 sky=mix(vec3(.58,.68,.94),vec3(1.06,1.08,1.11),smoothstep(.0,.45,L));
   vec3 lit=earth*(.025+sqrt(max(L,0.)))*sky;
   lit+=earth*vec3(.14,.28,.49)*smoothstep(-.22,.05,L);
   vec3 dark=vec3(.009,.028,.055)+earth*vec3(.046,.089,.147);
   float night=1.-smoothstep(-.35,.055,L);
   float lamps=max(0.,readMap(city,t).r-.098);
   float bloom=max(0.,textureLod(city,t,2.4).r-.105);
   float haze=max(0.,textureLod(city,t,4.).r-.104);
   float intensity=lamps*2.85+bloom*.93+haze*.66;
   vec3 lights=vec3(1.,.51,.19)*intensity + vec3(.24,.56,.45)*pow(lamps,2.);
   dark+=lights*night*(1.-clouds*.51)*smoothstep(0.,.26,n.z);
   vec3 c=mix(dark,lit,light);
   float air=pow(limb,2.85)*smoothstep(-.46,.75,L);
   c=mix(c,vec3(.12,.48,.96),air*.84);
   c+=vec3(.28,.65,.99)*air*.44;
   c+=vec3(.78,.93,1.)*pow(limb,11.)*smoothstep(-.15,.8,L)*.95;
   return c;
 }
 void main(){
  vec2 p=pos*space;
  vec3 axis=vec3(-sin(camera.z)*cos(camera.y),cos(camera.z)*cos(camera.y),sin(camera.y));
  float r=length(p);
  float aa=fwidth(r);
  float height=sqrt(max(0.,1.-r*r));
  vec3 n=vec3(p,height);
  vec2 t=uv(n);
  float L=dot(n,sun);
  vec3 albedo=readMap(surface,t).rgb;
  vec3 c=vec3(0.);
  float a=1.-smoothstep(1.-aa*.67,1.+aa*.67,r);
  if(body==0)c=terrestrial(n,t,albedo,L);
  else if(body==6)c=albedo*vec3(1.35,1.3,1.05)*(.45+.6*pow(height,.4));
  else {
   vec3 color=normalize(albedo+.005);
   float incidence=max(0.,L);
   float diffuse=pow(incidence,.62);
   vec3 material=albedo;
   if(body==1 || body==2 || body==7){
    float bump=clamp((albedo.r-readMap(surface,t+vec2(-.0008,-.0004)).r)*2.3,-.25,.25);
    diffuse=pow(max(0.,L+bump),.62);
    material*=body==2?vec3(1.32,1.32,1.36):vec3(1.4,1.42,1.46);
   }
   if(body==3)material=clamp((albedo-.52)*1.5+.55,0.,1.);
   if(body==5)material=clamp((albedo-.43)*1.37+.49,0.,1.);
   c=(.053*vec3(.65,.94,1.25)+diffuse*1.09)*material;
   c+=.088*pow(1.-height,3.)*color*smoothstep(-.6,.6,L);
   c+=vec3(.005,.012,.022);
   if(body==4){
    float d=-dot(n,axis)/dot(sun,axis);
    if(d>0.)c*=1.-ring(n+sun*d).a*.83;
   }
  }
  if(body==4){
   vec3 q=vec3(p,-dot(p,axis.xy)/axis.z);
   vec4 material=ring(q);
   float f=dot(-q,sun);
   if(f>0.)material.rgb*=.09+.91*smoothstep(.977,1.024,length(q+sun*f));
   float cover=material.a*(q.z>height?1.:1.-a);
   c=mix(c*a,material.rgb,cover);
   a+=cover*(1.-a);
   if(a>0.)c/=a;
  }
  if(body==0 || body==2 || body==5 || body==6 || body==8){
   float k=body==6?1.:pow(smoothstep(-.32,1.,L),1.25);
   float x=max(0.,r-1.);
   float amt=.82*exp(-x*165.)+.31*exp(-x*36.)+.095*exp(-x*13.);
   vec3 hue=(body==2||body==6||body==8)?vec3(1.,.47,.17):vec3(.125,.48,1.);
   vec3 hi=mix(hue,vec3(.82,.94,1.),exp(-x*114.)*.98);
   if(body!=0){hi=hue;amt*=body==6?.88:.26;}
   float rim=(1.-a)*clamp(k*amt,0.,1.);
   c=(c*a+hi*rim)/max(.0001,a+rim);
   a+=rim;
  }
  pixel=vec4(c,a);
 }`
  function create(canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: false,
      depth: false,
      preserveDrawingBuffer: true,
    })
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) throw Error('WebGL unavailable')
    const compact =
      gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096 ||
      navigator.connection?.saveData ||
      Math.min(innerWidth, innerHeight) <= 700
    const program = gl.createProgram()
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(kind)
      gl.shaderSource(shader, text)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const uniforms = Object.fromEntries(
      ['surface', 'cloud', 'city', 'rings', 'sun', 'camera', 'body', 'space'].map((name) => [
        name,
        gl.getUniformLocation(program, name),
      ])
    )
    const textures = []
    function upload(img, unit) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      if (!textures[unit]) textures[unit] = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, textures[unit])
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.uniform1i(uniforms[['surface', 'cloud', 'city', 'rings'][unit]], unit)
    }
    let pending = 0,
      id = 0
    async function load(index) {
      const seq = ++pending
      const files = [maps[index]]
      if (index === 0) files.push('clouds5', 'night4')
      if (index === 4) files.push('rings')
      const images = await Promise.all(
        files.map(async (name) => {
          const im = new Image()
          const folder =
            compact && ['clouds5', 'day5', 'night4', 'moon', 'mars', 'jupiter', 'rings'].includes(name)
              ? 'compact/'
              : ''
          im.src = 'assets/atlas/' + folder + name + (name === 'rings' ? '.png' : '.webp')
          await im.decode()
          return im
        })
      )
      if (seq !== pending) return false
      id = index
      images.forEach((im, k) => upload(im, id === 4 && k === 1 ? 3 : k))
      for (let j = 1; j <= 3; j++)
        if (!((id === 0 && j < 3) || (id === 4 && j === 3))) {
          gl.deleteTexture(textures[j] || null)
          textures[j] = null
          gl.uniform1i(uniforms[['', 'cloud', 'city', 'rings'][j]], 0)
        }
      gl.uniform1i(uniforms.body, id)
      gl.uniform1f(uniforms.space, id === 4 ? 2.45 : 1.24)
      return true
    }
    function draw(delta = 0, tilt = 0, lightAngle = null) {
      const [lng, lat, angle, ...dir] = view[id]
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform3f(uniforms.camera, ...[lng + delta, lat + tilt, angle].map((a) => (a * Math.PI) / 180))
      const sun = lightAngle || dir
      gl.uniform3fv(
        uniforms.sun,
        sun.map((a) => a / Math.hypot(...sun))
      )
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    return { draw, load }
  }
  return { create, view }
})()
