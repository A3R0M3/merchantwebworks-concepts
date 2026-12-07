import {Renderer} from './vendor/ogl/src/core/Renderer.js';
import {Program} from './vendor/ogl/src/core/Program.js';

export function createGlint(holder) {
  const canvas = document.createElement('canvas');
  if (!canvas.getContext('webgl',{alpha:true,depth:false,antialias:false})) return;
  const renderer = new Renderer({canvas,width:holder.clientWidth,height:holder.clientHeight-1,
    webgl:1,dpr:Math.min(devicePixelRatio,1.5),alpha:true,depth:false,antialias:false});
  const gl = renderer.gl;
  const program = new Program(gl,{
    vertex:`attribute vec2 position; varying vec2 uv;
      void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`,
    fragment:`precision mediump float; varying vec2 uv; uniform float travel;
      void main(){
        float x=(uv.x-.5)*2.;
        float arc=.2+.85*x*x;
        float edge=1.-smoothstep(.015,.056,abs(uv.y-arc));
        float shine=1.-smoothstep(.01,.19,abs(uv.x-travel));
        vec3 tone=mix(vec3(.60,.51,.39),vec3(.43,.35,.47),smoothstep(.0,.45,shine));
        tone=mix(tone,vec3(.93,.92,.9),smoothstep(.45,1.,shine));
        gl_FragColor=vec4(tone*edge,edge);
      }`,
    uniforms:{travel:{value:0}},cullFace:null,depthTest:false
  });
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program.program,'position');
  if(position < 0){program.remove();gl.deleteBuffer(buffer);return;}
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  renderer.setViewport(gl.drawingBufferWidth,gl.drawingBufferHeight);
  holder.append(canvas);
  let lost = false;
  canvas.addEventListener('webglcontextlost',() => {lost=true; canvas.remove();},{once:true});
  return {
    draw(progress){
      if(lost) return;
      canvas.style.visibility='visible';
      program.uniforms.travel.value=progress;
      program.use();
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    hide(){canvas.style.visibility='hidden';},
    destroy(){
      canvas.remove();
      if(lost) return;
      gl.deleteBuffer(buffer);
      program.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}
