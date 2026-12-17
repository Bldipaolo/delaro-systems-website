// A continuous ruled surface. Each control point describes the spine (xyz),
// the span of the glass fins (xyz), and the amount of bow in the span.
const poses = [
  [
    [-1.35, -0.82, 0.4, 0.3, 0.08, 0.02, 0.05],
    [-0.65, -0.455, 0.34, 0.12, 0.26, 0.1, 0.07],
    [-0.28, -0.38, 0.27, 0.2, 0.33, 0.22, 0.1],
    [0.025, -0.23, 0.22, 0.25, 0.34, 0.28, 0.1],
    [0.13, -0.04, 0.13, 0.43, 0.04, 0.15, 0.09],
    [0.015, 0.13, 0.04, 0.38, -0.17, -0.12, 0.13],
    [-0.025, 0.26, -0.12, 0.26, -0.26, -0.23, 0.08],
    [0.22, 0.39, -0.18, 0.4, -0.26, -0.08, 0.09],
    [0.71, 0.59, -0.23, 0.44, -0.18, 0.04, 0.1],
    [1.04, 0.88, -0.27, 0.44, -0.18, 0.04, 0.1],
  ],
  [
    [-0.79, -0.6, -0.15, 0.13, 0.1, 0.2, 0.15],
    [-0.52, -0.36, -0.17, 0.03, 0.22, 0.21, 0.11],
    [-0.22, -0.15, -0.15, 0.24, 0.24, 0.15, 0.08],
    [-0.09, 0.14, -0.12, 0.23, 0.02, 0.1, 0.08],
    [0.1, 0.23, -0.07, 0.15, -0.21, 0.16, 0.12],
    [0.26, 0.02, 0.11, -0.2, -0.16, 0.3, 0.08],
    [0.09, -0.16, 0.26, -0.15, 0.18, 0.18, 0.1],
    [-0.1, -0.09, 0.32, 0.21, 0.13, -0.12, 0.06],
    [-0.04, 0.23, 0.37, 0.19, -0.09, -0.17, 0.06],
    [0.67, 0.81, 0.45, 0.35, -0.06, 0.09, 0.08],
  ],
  [
    [-0.78, -0.66, 0.31, 0.2, 0.1, -0.1, 0.08],
    [-0.51, -0.48, 0.25, 0.34, 0.13, -0.15, 0.02],
    [-0.23, -0.33, 0.16, 0.37, 0.12, -0.22, 0.04],
    [-0.06, -0.19, 0.11, 0.29, 0.1, -0.18, 0.04],
    [0.01, -0.06, 0.06, 0.14, -0.06, -0.22, 0.04],
    [0.05, 0.07, 0.01, 0.13, -0.065, -0.24, 0.04],
    [0.13, 0.22, -0.05, 0.27, -0.055, -0.15, 0.03],
    [0.25, 0.35, -0.12, 0.36, -0.03, -0.03, 0.06],
    [0.39, 0.52, -0.17, 0.3, -0.08, 0.05, 0.07],
    [0.58, 0.79, -0.21, 0.24, -0.14, 0.17, 0.11],
  ],
  [
    [-1.3, -0.38, -0.4, 0.31, 0.04, 0.06, 0.05],
    [-0.84, -0.29, -0.32, 0.32, 0.09, 0.07, 0.05],
    [-0.51, -0.25, -0.25, 0.26, 0.12, 0.1, 0.04],
    [-0.25, -0.17, -0.21, 0.14, 0.2, 0.18, 0.06],
    [-0.08, -0.11, -0.15, 0.11, 0.24, 0.25, 0.04],
    [0.042, -0.02, -0.06, -0.05, 0.26, 0.3, 0.06],
    [0.16, 0.09, 0.08, -0.18, 0.24, 0.32, 0.11],
    [0.24, 0.22, 0.15, -0.29, 0.16, 0.24, 0.08],
    [0.33, 0.38, 0.23, -0.34, 0.09, 0.09, 0.09],
    [0.5, 0.7, 0.32, -0.34, 0.09, 0.06, 0.09],
  ],
];

function point(pose, u, v) {
  const t = u * (pose.length - 1);
  const i = Math.min(Math.floor(t), pose.length - 2);
  const f = t - i;
  const [x, y, z, a, b, c, bow] = pose[i].map((q, k) => {
    const p = pose[Math.max(0, i - 1)][k];
    const r = pose[i + 1][k];
    const s = pose[Math.min(i + 2, pose.length - 1)][k];
    return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)));
  });
  const w = v - 0.5;
  return [x + a * w, y + b * w, z + c * w + bow * (1 - 4 * w * w)];
}

const vertex = `
attribute vec2 uv;
attribute vec3 a,b,ta,tb,sa,sb;
uniform vec4 mixPose;
uniform vec2 scale, offset, gaze;
uniform float clock, split;
varying vec2 st;
varying vec3 pos, tangent, span;
void main(){
  st = uv;
  vec3 p=mix(a,b,mixPose.y);
  tangent=mix(ta,tb,mixPose.y);
  span=mix(sa,sb,mixPose.y);
  float t = uv.x*6.283;
  float panel = floor(uv.y*4.)-1.5;
  p.xy += split*panel*vec2(.043*sin(t-1.), .057*cos(t+.6));
  p.x += .028*sin(t*1.9+clock)*sin(t*.5);
  p.y += .017*cos(t*1.35+clock*.77+uv.y*1.4);
  p.z += .036*cos(t*2.5+uv.y*4.+clock);
  tangent.xy += split*panel*6.283*vec2(.043*cos(t-1.),-.057*sin(t+.6));
  tangent.x += .028*6.283*(1.9*cos(t*1.9+clock)*sin(t*.5)+.5*sin(t*1.9+clock)*cos(t*.5));
  tangent.y -= .017*6.283*1.35*sin(t*1.35+clock*.77+uv.y*1.4);
  span.y -= .017*1.4*sin(t*1.35+clock*.77+uv.y*1.4);
  float wave = .036*sin(t*2.5+uv.y*4.+clock);
  tangent.z -= wave*6.283*2.5;
  span.z -= wave*4.;
  p.xy += p.z*gaze;
  tangent.xy += tangent.z*gaze;
  span.xy += span.z*gaze;
  pos = p;
  gl_Position=vec4(offset+scale*p.xy,-p.z,1.);
}`;

const fragment = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 st;
varying vec3 pos, tangent, span;
uniform float clock;
float beam(float v,float spread){return exp(-v*v*spread);}
void main(){
  vec3 n=normalize(cross(tangent,span));
  if(n.z<0.) n=-n;
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float line=st.y*32.;
  float du=clamp(fwidth(line)*.7,.018,1.);
  float across=fract(line);
  float f=st.x*12.+st.y*1.3+clock*.51;
  float rim=pow(1.-abs(n.z),2.);
  float l=dot(r,normalize(vec3(.46,.86,-.23)))+.22*sin(f);
  float light=beam(l-.45,7.)+.5*beam(l+.86,14.);
  float spec=beam(l-.48,260.)+.44*beam(l+.77,95.);
  float stripe=beam(across-.28,12.)*.63+.27;
  float glint=1.-smoothstep(.02,.058+du*.76,abs(across-.14));
  float edge=1.-smoothstep(.0,.006+du*.015,min(st.y,1.-st.y));
  float fine=.82+.18*cos(line*3.14159);
  float tail=smoothstep(-.75,-.04,pos.x);
  float shade=.62+.38*sin(st.x*19.-st.y*1.65+.8+clock*.36);
  float illum=(light*.68+spec*.47+.25*rim)*(.56+.44*shade);
  vec3 deep=vec3(.012,.058,.092);
  vec3 teal=vec3(.043,.56,.53);
  vec3 mint=vec3(.47,1.,.92);
  vec3 silk=vec3(.81,.99,1.);
  vec3 col=deep+teal*(.028+.26*shade+.75*illum)+mint*rim*.24;
  col+=silk*(.61*spec+.24*pow(light,3.))*(.32+.68*shade);
  col*=mix(stripe,.76,du);
  col+=mix(mint,silk,light*.75)*(glint*(1.-du*.86)*fine+edge*.56)*(.095+illum*1.03+.17*shade);
  col+=vec3(.01,.05,.077)*(.4+cos(f)*.35);
  col=mix(vec3(.028,.067,.097),col,(.17+.83*tail)*(.82+.18*sin(f*.51)));
  gl_FragColor=vec4(col,1.);
}`;

export function makeHorizon(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
  const program = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const rows = 180,
    cols = 14,
    stride = 2;
  const mesh = [],
    indices = [];
  const frames = poses.map(() => []);
  const derivative = (a, b) => a.map((v, i) => (v - b[i]) * 5000);
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const u = i / rows,
          v = (s + j / cols) / 4;
        const k = mesh.length / stride;
        mesh.push(u, v - (j === cols ? 0.000001 : 0));
        poses.forEach((shape, n) => {
          const pt = (i, j) => point(shape, Math.max(0, Math.min(1, i)), j);
          frames[n].push(
            ...pt(u, v),
            ...derivative(pt(u + 0.0001, v), pt(u - 0.0001, v)),
            ...derivative(pt(u, v + 0.0001), pt(u, v - 0.0001)),
          );
        });
        if (i < rows && j < cols) indices.push(k, k + 1, k + 1 + cols, k + 1, k + 2 + cols, k + 1 + cols);
      }
  }
  const buffer = (type, values) => {
    const handle = gl.createBuffer();
    gl.bindBuffer(type, handle);
    gl.bufferData(type, values, gl.STATIC_DRAW);
    return handle;
  };
  buffer(gl.ARRAY_BUFFER, new Float32Array(mesh));
  buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices));
  const locations = new Map(
    ['uv', 'a', 'b', 'ta', 'tb', 'sa', 'sb'].map((name) => [name, gl.getAttribLocation(program, name)]),
  );
  const attr = (name, size, stride, offset) => {
    const loc = locations.get(name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
  };
  attr('uv', 2, 2, 0);
  const geometry = frames.map((values) => buffer(gl.ARRAY_BUFFER, new Float32Array(values)));
  let bound = -1;
  gl.enable(gl.DEPTH_TEST);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const clock = uniform('clock'),
    gaze = uniform('gaze'),
    offset = uniform('offset');
  const scale = uniform('scale'),
    mixPose = uniform('mixPose'),
    split = uniform('split');
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (width * height)));
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const mobile = width <= 760 && height > width;
    const unit = mobile ? Math.min(width * 1.4, height * 0.74) : Math.min(width * 0.68, height * 1.15);
    gl.uniform2f(scale, (2 * unit) / width, (2 * unit) / height);
    gl.uniform2f(offset, mobile ? 0.18 : 0.485, mobile ? -0.61 : -0.06);
  }
  resize();
  function draw(position, time, x, y) {
    const base = Math.min(2, Math.floor(position));
    if (base !== bound) {
      for (let k = 0; k < 2; k++) {
        gl.bindBuffer(gl.ARRAY_BUFFER, geometry[base + k]);
        const suffix = k ? 'b' : 'a';
        attr(suffix, 3, 9, 0);
        attr('t' + suffix, 3, 9, 3);
        attr('s' + suffix, 3, 9, 6);
      }
      bound = base;
    }
    gl.uniform4f(mixPose, 0, position - base, 0, 0);
    const open = Math.max(0, 1 - Math.abs(1 - position));
    const close = Math.max(0, 1 - Math.abs(2 - position));
    gl.uniform1f(split, open + close * 0.52);
    gl.uniform1f(clock, time);
    gl.uniform2f(gaze, x * 0.13, y * 0.1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  }
  draw.resize = resize;
  return draw;
}
