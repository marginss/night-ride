// Final picture: the pixelled world, the menu and scene titles.

export const VERT_SRC = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
 uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
 gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const showFrag = (worldColor) => `#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 color;
uniform float fade;
uniform sampler2D menuTex;
uniform sampler2D ui; // live text: scene title and menu rows
uniform vec4 menuState; // page, selected row, number of rows, brightness of the first row
uniform vec3 toast;
uniform float uiScale, effects, started;
uniform vec2 viewport;

vec3 sceneToast(vec3 c, vec2 q){
 if(toast.x < 0.0 || menuState.x >= 0.5) return c;
 float fadeIn = smoothstep(0.0, 1.0, toast.y);
 float fadeOut = 1.0 - smoothstep(6.0, 7.4, toast.y);
 float a = fadeIn * fadeOut;
 if(a <= 0.001) return c;
 float s = uiScale * 0.60;
 float lift = (1.0 - fadeIn) * 10.0;
 vec2 p = floor(vec2(q.x, (q.y - 1.0)) * viewport / s + vec2(-56.0, 82.0 - lift)) + 0.5;
 if(p.x < 0.0 || p.x >= 840.0 || p.y < 0.0 || p.y >= 48.0) return c;
 if(p.y < 40.0){
  vec4 title = textureLod(ui, (p + vec2(8.0, 0.0)) / vec2(1024.0, 768.0), 0.0);
  c = mix(c, title.rgb, title.a * a * 0.68);
 } else if(p.y >= 42.0 && p.y < 44.0 && p.x < toast.z){
  c = mix(c, vec3(0.92, 0.76, 0.50), a * 0.34);
 }
 return c;
}

uniform vec2 menuSize;
uniform float uiTime;

vec4 ink(vec2 p){
 return textureLod(menuTex, p / vec2(2048.0, 1024.0), 0.0);
}

vec3 menuOverlay(vec3 c, vec2 uvScreen){
 if(menuState.x < 0.5) return c;
 bool settings = menuState.x > 1.5;
 vec2 p = uvScreen * menuSize - vec2(menuSize.x * 0.082, (menuSize.y - 1024.0) * 0.5);
 float width = settings ? 760.0 : 590.0;
 p = floor(p);
 float shade = 1.0 - smoothstep(width * 0.68, width + 390.0, p.x);
 c = mix(c, vec3(0.014, 0.029, 0.077), shade * 0.86 + 0.065);
 float leftEdge = -36.0;
 bool pauseFooter = !settings && started > 0.5 && p.y >= 914.0 && p.y < 974.0;
 if(p.x < leftEdge || (p.x >= 768.0 && !pauseFooter) || p.x >= 1080.0 || p.y < 0.0 || p.y >= 1024.0) return c;
 float pitch = settings ? 78.0 : 80.0;
 float first = settings ? 294.0 : 546.0;
 float row = floor((p.y - first) / pitch + 0.5);
 float y = p.y - first - row * pitch;
 bool selected = row == menuState.y;
 float pulse = 0.5 + 0.5 * sin(uiTime * 2.35);
 vec3 gold = vec3(1.0, 0.809, 0.504);
 if(row >= 0.0 && row < menuState.z && p.x >= leftEdge && p.x < width && abs(y) < 34.0){
  vec2 cell = floor(vec2(p.x, y) / 3.0) * 3.0 + 1.5;
  float grad = 1.0 - smoothstep(width * 0.72, width, cell.x);
  float inset = min(cell.x - leftEdge, width - cell.x) + 32.0 - abs(cell.y);
  if(selected && inset >= 9.0){
   c = mix(c, vec3(0.87, 0.64, 0.34), grad * (0.14 + 0.035 * pulse));
   c += gold * grad * (0.48 + 0.12 * pulse) * step(29.0, abs(cell.y));
   float r = abs(cell.x + 10.5) + abs(cell.y);
   c += gold * (0.27 * exp(-r * 0.088) + 1.0 - smoothstep(7.0, 9.0, r) + 0.52 * (1.0 - smoothstep(0.3, 1.8, abs(r - 13.0))));
  }
 }
 vec4 glyph = vec4(0.0);
 if(pauseFooter){
  if(p.x >= 0.0 && p.x < 300.0) glyph = ink(p + 0.5);
 } else if(p.x >= 0.0 && p.x < 768.0){
  if(p.y < first - 40.0) glyph = ink(p + 0.5 + vec2(settings ? 768.0 : 0.0, 0.0));
  else if(row >= 0.0 && row < menuState.z && abs(y) < 36.0){
   glyph = textureLod(ui, vec2(p.x + 0.5, 168.5 + row * 80.0 + y) / vec2(1024.0, 768.0), 0.0);
   if(!settings && row == 0.0) glyph.rgb *= menuState.w;
   if(!selected) glyph.rgb *= vec3(0.75, 0.80, 0.88);
   else if(p.x < 530.0 && glyph.r > 0.5) glyph.rgb = mix(glyph.rgb, gold, 0.48);
  }
 }
 return mix(c, glyph.rgb, glyph.a);
}

${worldColor}
void main(){
 vec2 screenUv = vec2(uv.x, 1.0 - uv.y);
 vec3 c = worldColor(uv);
 c = menuOverlay(c, screenUv);
 c = sceneToast(c, screenUv);
 color = vec4(c * fade, 1.0);
}
`;
