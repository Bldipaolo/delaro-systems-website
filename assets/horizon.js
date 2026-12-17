// A continuous ruled surface. Each control point describes the spine (xyz),
// the span of the glass fins (xyz), and the amount of bow in the span.
const spine = [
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
];

function point(u, v) {
  u = Math.max(0, Math.min(1, u));
  const t = u * (spine.length - 1);
  const i = Math.min(Math.floor(t), spine.length - 2);
  const f = t - i;
  const [x, y, z, a, b, c, bow] = spine[i].map((q, k) => {
    const p = spine[Math.max(0, i - 1)][k];
    const r = spine[i + 1][k];
    const s = spine[Math.min(i + 2, spine.length - 1)][k];
    return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)));
  });
  const w = v - 0.5;
  return [x + a * w, y + b * w, z + c * w + bow * (1 - 4 * w * w)];
}

const vertex = `
attribute vec2 uv, tile;
attribute vec4 piece; // arrival delay, float phase, opening position (xy)
attribute vec3 surface, along, across, pivot, drift;
uniform float journey;
varying vec3 cut;
uniform mat3 view;
uniform vec2 scale, offset, gaze;
uniform float clock;
varying vec2 st;
varying vec3 tangent, span;
varying vec2 position;
void main(){
  st = uv;
  // First gather the floating pieces along the spine, then close the seams.
  float spread = 1.-smoothstep(0.,.72,journey-piece.x);
  float floating = 1.-smoothstep(0.,.53,journey-.24*piece.x);
  cut=vec3(tile,spread);
  vec3 p=surface;
  tangent=along;
  span=across;
  float t = uv.x*6.283;
  p.x += .028*sin(t*1.9+clock)*sin(t*.5);
  p.y += .017*cos(t*1.35+clock*.77+uv.y*1.4);
  p.z += .036*cos(t*2.5+uv.y*4.+clock);
  tangent.x += .028*6.283*(1.9*cos(t*1.9+clock)*sin(t*.5)+.5*sin(t*1.9+clock)*cos(t*.5));
  tangent.y -= .017*6.283*1.35*sin(t*1.35+clock*.77+uv.y*1.4);
  span.y -= .017*1.4*sin(t*1.35+clock*.77+uv.y*1.4);
  float wave = .036*sin(t*2.5+uv.y*4.+clock);
  tangent.z -= wave*6.283*2.5;
  span.z -= wave*4.;
  if (spread > 0.) {
    // Each piece has its own phase, shared by all vertices on that piece.
    float phase=piece.y;
    float beat=clock*(1.1+.35*sin(phase));
    vec3 bob=vec3(.025*cos(beat+phase),.033*sin(beat*1.3+phase*2.1),.042*cos(beat-phase));
    float angle=spread*.25*sin(phase)+floating*(.72*cos(phase)+.2*sin(beat+phase));
    float c=cos(angle),s=sin(angle);
    mat2 tilt=mat2(c,s,-s,c);
    p-=pivot;
    p.xz=tilt*p.xz;
    tangent.xz=tilt*tangent.xz;
    span.xz=tilt*span.xz;
    float roll=floating*(.86*sin(phase*1.7)+.18*cos(beat-phase));
    mat2 bank=mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
    p.xy=bank*p.xy;
    tangent.xy=bank*tangent.xy;
    span.xy=bank*span.xy;
    vec3 center=pivot+drift*spread;
    vec3 anchor=view*center;
    vec3 free=vec3(piece.zw,.3*sin(phase*2.1));
    p=view*(p*(1.-.23*spread-.205*floating))+mix(anchor,free+bob,floating);
  } else {
    p=view*p;
  }
  tangent=view*tangent;
  span=view*span;
  p.xy += p.z*gaze;
  tangent.xy += tangent.z*gaze;
  span.xy += span.z*gaze;
  gl_Position=vec4(offset+scale*p.xy,-p.z,1.);
  position=vec2(p.x,gl_Position.y);
}`;

const fragment = `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 cut;
varying vec2 st;
varying vec3 tangent, span;
varying vec2 position;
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
  float tail=smoothstep(-.75,-.04,position.x);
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
  // A thin reflection on exposed edges disappears when they close.
  vec2 border=min(cut.xy,1.-cut.xy)/max(fwidth(cut.xy),vec2(.0001));
  float bevel=1.-smoothstep(0.,1.3,min(border.x,border.y));
  col+=cut.z*bevel*mint*(.4+.52*illum);
  // Keep loose pieces clear of the fixed navigation and scroll controls.
  float fade = cut.z*smoothstep(.67,.9,abs(position.y));
  gl_FragColor=vec4(col,1.)*(1.-fade);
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
  const bands = 4,
    tiles = 18,
    rows = 10,
    cols = 14;
  const mesh = [],
    indices = [],
    geometry = [];
  const derivative = (a, b) => a.map((v, i) => (v - b[i]) * 5000);
  function sample(u, v) {
    geometry.push(
      ...point(u, v),
      ...derivative(point(u + 0.0001, v), point(u - 0.0001, v)),
      ...derivative(point(u, v + 0.0001), point(u, v - 0.0001)),
    );
  }

  // A golden-angle spiral spaces the pieces without a visible grid.
  // Assign nearby starting points to neighboring cuts to limit crossings.
  const field = Array.from({ length: tiles * bands }, (_, i) => {
    const theta = i * Math.PI * (3 - Math.sqrt(5));
    const r = Math.sqrt((i + 0.5) / (tiles * bands));
    const y = 0.82 * r * Math.sin(theta);
    return [0.405 * r * Math.cos(theta) + 0.235 * y + 0.061, y];
  }).sort((a, b) => a[1] - b[1]);

  // Duplicate boundary vertices so every piece can move independently.
  // Keep the original 180 x 56 cells and render them in one draw call.
  for (let section = 0; section < tiles; section++) {
    const starts = field.slice(section * bands, (section + 1) * bands).sort((a, b) => a[0] - b[0]);
    for (let band = 0; band < bands; band++) {
      const centerU = (section + 0.5) / tiles;
      const centerV = (band + 0.5) / bands;
      const pivot = point(centerU, centerV);
      // Fan out from the spine. A fixed phase keeps the pieces in order
      // while varying their depth and the angle at which they catch light.
      const center = point(centerU, 0.5);
      const phase = section * 1.71 + band * 1.19;
      const drift = pivot.map((value, k) => (value - center[k]) * 0.57 + Math.sin(phase + k * 1.94) * 0.021);
      const delay = 0.19 * (1 - centerU) + 0.02 * band;
      for (let i = 0; i <= rows; i++)
        for (let j = 0; j <= cols; j++) {
          const u = (section * rows + i) / (tiles * rows),
            v = (band + j / cols) / bands;
          const k = mesh.length / 4;
          mesh.push(u, v - (j === cols ? 0.000001 : 0), i / rows, j / cols);
          sample(u, v);
          geometry.push(...pivot, ...drift, delay, phase, ...starts[band]);
          if (i < rows && j < cols) indices.push(k, k + 1, k + 1 + cols, k + 1, k + 2 + cols, k + 1 + cols);
        }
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
  const attr = (name, size, stride, offset) => {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
  };
  attr('uv', 2, 4, 0);
  attr('tile', 2, 4, 2);
  buffer(gl.ARRAY_BUFFER, new Float32Array(geometry));
  const stride = 19;
  attr('surface', 3, stride, 0);
  attr('along', 3, stride, 3);
  attr('across', 3, stride, 6);
  attr('pivot', 3, stride, 9);
  attr('drift', 3, stride, 12);
  attr('piece', 4, stride, 15);
  gl.enable(gl.DEPTH_TEST);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const journey = uniform('journey');
  const clock = uniform('clock'),
    gaze = uniform('gaze'),
    offset = uniform('offset');
  const scale = uniform('scale'),
    view = uniform('view');
  const rotation = new Float32Array(9);
  // Orbit around the diagonal running from the lower left to the upper
  // right. Transform both surface derivatives so reflections follow the turn.
  const axis = [0.66, 0.72, -0.32];
  const length = Math.hypot(...axis);
  const [a, b, c] = axis.map((value) => value / length);
  let sx, sy, mobile, previousPosition;

  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (width * height)));
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    mobile = width <= 760 && height > width;
    const unit = mobile ? Math.min(width * 1.4, height * 0.74) : Math.min(width * 0.68, height * 1.15);
    sx = (2 * unit) / width;
    sy = (2 * unit) / height;
    previousPosition = undefined;
  }
  resize();

  function camera(t) {
    // Land on the original camera and scale with zero velocity.
    const remaining = (1 - t) * (1 - t) * (1 + 2 * t);
    const zoom = 1 - 0.17 * remaining;
    const angle = -1.2 * remaining;
    const cos = Math.cos(angle),
      sin = Math.sin(angle),
      k = 1 - cos;
    // Rodrigues rotation in WebGL column-major order.
    rotation[0] = cos + a * a * k;
    rotation[1] = b * a * k + c * sin;
    rotation[2] = c * a * k - b * sin;
    rotation[3] = a * b * k - c * sin;
    rotation[4] = cos + b * b * k;
    rotation[5] = c * b * k + a * sin;
    rotation[6] = a * c * k + b * sin;
    rotation[7] = b * c * k - a * sin;
    rotation[8] = cos + c * c * k;
    gl.uniform1f(journey, t);
    gl.uniformMatrix3fv(view, false, rotation);
    gl.uniform2f(scale, sx * zoom, sy * zoom);
    if (mobile) gl.uniform2f(offset, 0.18 - 0.09 * remaining, -0.61 - 0.04 * remaining);
    else gl.uniform2f(offset, 0.485 + 0.075 * remaining, -0.06 - 0.045 * remaining);
  }

  function draw(position, time, x, y) {
    if (position !== previousPosition) {
      camera(position);
      previousPosition = position;
    }
    gl.uniform1f(clock, time);
    gl.uniform2f(gaze, x * 0.13, y * 0.1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  }
  draw.resize = resize;
  return draw;
}
