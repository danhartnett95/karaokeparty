/* Karaoke Party — home screen light show.
   Real-time volumetric club lighting drawn on the graphics card (WebGL): moving-head beams cutting
   through drifting haze, fixtures blooming to white, dust sparkling inside the light, a crowd in soft
   silhouette, all locked to a 124 BPM beat with a new colour look every 8 bars.
   Renders only while the home screen is on screen. Falls back to the plain CSS background if WebGL
   is unavailable. TV-safe mode and "reduce motion" get a single still frame. */
(function () {
    'use strict';

    var BPM = 124;
    var canvas = document.getElementById('clubCanvas');
    var page = document.getElementById('landingPage');
    if (!canvas || !page) return;

    var gl = null;
    try {
        gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }) ||
             canvas.getContext('experimental-webgl');
    } catch (e) { gl = null; }
    if (!gl) return; // keep the CSS background

    var VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

    var FRAG = [
        'precision highp float;',
        'uniform vec2 uRes;',
        'uniform float uTime;',
        'uniform float uBeat;',
        'uniform float uCalm;',
        '',
        'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
        'float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);',
        '  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}',
        'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
        '',
        // Colour looks: A = back-light colour, B = top-light colour
        'vec3 lookA(float k){',
        '  if(k<.5) return vec3(1.,.06,.52);',      // hot magenta
        '  if(k<1.5) return vec3(.05,.62,1.);',     // electric cyan
        '  if(k<2.5) return vec3(1.,.42,.04);',     // amber
        '  return vec3(.62,.16,1.);}',              // ultraviolet
        'vec3 lookB(float k){',
        '  if(k<.5) return vec3(.12,.2,1.);',       // deep blue
        '  if(k<1.5) return vec3(.7,.12,1.);',      // violet
        '  if(k<2.5) return vec3(1.,.08,.45);',     // magenta
        '  return vec3(.95,.92,1.);}',              // cold white
        '',
        // A beam from source s, direction angle ang (0 = straight up), cone spread; returns light along it
        'float beam(vec2 p,vec2 s,float ang,float spread,float len){',
        '  vec2 d=vec2(sin(ang),cos(ang));vec2 v=p-s;float t=dot(v,d);',
        '  if(t<0.) return 0.;',
        '  float perp=abs(v.x*d.y-v.y*d.x);',
        '  float w=.0035+t*spread;',
        '  float core=exp(-perp*perp/(w*w));',
        '  float halo=exp(-perp/(w*2.6))*.22;',
        '  return (core+halo)*exp(-t/len);}',
        '',
        'void main(){',
        '  vec2 uv=gl_FragCoord.xy/uRes;',
        '  float asp=uRes.x/uRes.y;',
        '  vec2 p=vec2(uv.x*asp,uv.y);',
        '  float t=uTime;',
        '  float beat=uBeat;',
        '  float ph=fract(beat);',
        '  float pump=exp(-ph*4.5);',
        '  float bar=floor(beat/4.);',
        '  float look=mod(floor(bar/8.),4.);',
        '  float nextLook=mod(look+1.,4.);',
        '  float xf=smoothstep(28.,32.,mod(beat,32.));',            // blend into the next look over the last bar
        '  vec3 cA=mix(lookA(look),lookA(nextLook),xf);',
        '  vec3 cB=mix(lookB(look),lookB(nextLook),xf);',
        '  float sect=mod(floor(beat/16.),4.);',                    // movement/chase pattern every 4 bars
        '',
        // Haze: two drifting layers of smoke, thicker low down
        '  float f1=fbm(p*vec2(1.6,2.4)+vec2(t*.035,-t*.06));',
        '  float f2=fbm(p*vec2(3.4,4.2)-vec2(t*.05,t*.025)+f1*1.3);',
        '  float fog=.18+1.35*f2*f2+.35*smoothstep(.9,.1,uv.y);',
        '',
        '  vec3 col=vec3(0.);',
        '  float lit=0.;',
        '',
        // Back row: 8 fixtures behind the crowd firing up and out through the haze
        '  float fan=.22+.38*(.5+.5*sin(t*.42));',
        '  for(int i=0;i<8;i++){',
        '    float fi=float(i);',
        '    float c=(fi-3.5)/3.5;',
        '    vec2 s=vec2(mix(.07,.93,fi/7.)*asp,.215);',
        '    float sweep=.32*sin(t*.55+fi*.85);',
        '    float xc=(sect==1.)?(mod(fi,2.)*2.-1.)*.45*sin(t*.9):0.;',
        '    float ang=c*fan+sweep+xc;',
        '    float on=.55+.45*pump;',
        '    if(sect==1.){float st=floor(beat*2.);on=(mod(st+fi,8.)<2.)?1.:.08;on*=.55+.45*exp(-fract(beat*2.)*3.);}',
        '    if(sect==2.){on=(mod(floor(beat)+fi,2.)<1.)?(.35+.65*pump):.12;}',
        '    if(sect==3.){on=.4+.6*pump;}',
        '    float b=beam(p,s,ang,.085,.95)*on;',
        '    vec2 v=p-s;',
        '    float glare=on*(.00045/(dot(v,v)+.00035));',
        '    float streak=on*exp(-abs(v.y)*260.)*exp(-abs(v.x)*14.)*.18;',
        '    col+=cA*(b*fog*1.5)+mix(cA,vec3(1.),.55)*(glare+streak);',
        '    lit+=b;',
        '  }',
        '',
        // Top rig: 6 moving heads above the frame sweeping down over the room
        '  for(int i=0;i<6;i++){',
        '    float fi=float(i);',
        '    vec2 s=vec2(mix(.1,.9,fi/5.)*asp,1.06);',
        '    float ang=3.14159+.55*sin(t*.33+fi*1.37)+.25*sin(t*.71+fi*2.1);',
        '    float on=(sect==2.)?(.5+.5*pump):.75;',
        '    float b=beam(p,s,ang,.06,1.3)*on;',
        '    col+=cB*(b*fog*1.1);',
        '    lit+=b*.7;',
        '  }',
        '',
        // Ambient wash from the lights bouncing around the room
        '  col+=cA*.05*(.6+.4*pump)*smoothstep(.0,.6,1.-uv.y)+cB*.04*uv.y;',
        '',
        // Dust and haze particles sparkling only inside the light
        '  vec2 g=p*vec2(46.,46.)+vec2(t*.15,t*.45);',
        '  vec2 gi=floor(g);vec2 gf=fract(g)-.5;',
        '  float h=hash(gi);',
        '  vec2 off=vec2(hash(gi+3.1),hash(gi+7.7))-.5;',
        '  float mote=step(.9,h)*smoothstep(.07,.0,length(gf-off*.7));',
        '  col+=vec3(1.)*mote*smoothstep(.25,1.2,lit)*.8;',
        '',
        // Crowd: two rows of soft, out-of-focus silhouettes (back row hazier), a few hands and phones up
        '  float bob=(1.-pump)*(1.-uCalm);',
        '  float phones=0.;',
        '  float dFront=1.,dBack=1.;',
        '  for(int row=0;row<2;row++){',
        '    float fr=float(row);',
        '    float n=mix(24.,14.,fr);',
        '    float baseY=mix(.205,.15,fr);',
        '    float hr0=mix(.015,.026,fr);',
        '    float x=uv.x*asp*n;',
        '    for(int k=-1;k<=1;k++){',
        '      float cell=floor(x)+float(k);',
        '      float r1=hash(vec2(cell,1.3+fr*17.)),r2=hash(vec2(cell,5.1+fr*17.)),r3=hash(vec2(cell,9.7+fr*17.)),r4=hash(vec2(cell,2.9+fr*17.));',
        '      float hx=(cell+.5+(r1-.5)*.6)/n/asp;',
        '      float hr=hr0*(.85+.3*r3);',
        '      float hy=baseY+(r2-.5)*hr*1.6+.006*bob*((mod(cell,2.)<1.)?1.:.4);',
        '      vec2 q=vec2((uv.x-hx)*asp,uv.y-hy);',
        '      float dHead=length(q*vec2(1.08,.9))-hr;',
        '      vec2 sq=q-vec2(0.,-hr*2.15);',
        '      float dBody=length(sq*vec2(.42,.9))-hr*1.25;',
        '      dBody=min(dBody,max(abs(sq.x)-hr*2.9,sq.y));',
        '      float d=min(dHead,dBody);',
        '      if(r4>.68){',
        '        float side=(r2>.5)?1.:-1.;',
        '        float sway=.25*sin(t*1.3+cell*2.1)*(1.-uCalm);',
        '        vec2 a0=vec2(side*hr*1.6,-hr*1.1);',
        '        vec2 a1=vec2(side*hr*(2.3+r3),hr*1.6);',
        '        vec2 a2=vec2(side*hr*(1.4+sway+r1*.8),hr*(4.4+r2*1.4));',
        '        vec2 pa=q-a0,ba=a1-a0;float h1=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);',
        '        float dA=length(pa-ba*h1)-hr*.34;',
        '        pa=q-a1;ba=a2-a1;h1=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);',
        '        dA=min(dA,length(pa-ba*h1)-hr*.28);',
        '        dA=min(dA,length(q-a2)-hr*.42);',
        '        d=min(d,dA);',
        '        if(r4>.9){',
        '          vec2 pq=q-(a2+vec2(0.,hr*.75));',
        '          vec2 bx=abs(pq)-vec2(hr*.32,hr*.58);',
        '          float dP=length(max(bx,0.))+min(max(bx.x,bx.y),0.);',
        '          phones+=(smoothstep(.002,-.002,dP)*1.4+exp(-max(dP,0.)*260.)*.35)*(1.-fr*.45);',
        '        }',
        '      }',
        '      if(row==0) dBack=min(dBack,d); else dFront=min(dFront,d);',
        '    }',
        '  }',
        '  dFront=min(dFront,uv.y-.1);',
        '  float back=smoothstep(.005,-.005,dBack);',
        '  float front=smoothstep(.007,-.007,dFront);',
        '  float rim=smoothstep(.012,.0,abs(dBack))*(1.-back)+smoothstep(.016,.0,abs(dFront))*(1.-front)*.8;',
        '  col=mix(col,col*.18+cA*.006,back);',
        '  col+=cA*rim*.28*(.55+.45*pump)*(1.-front);',
        '  col=mix(col,vec3(.004,.002,.008),front);',
        '  col+=vec3(.75,.85,1.)*phones;',
        '',
        // Occasional strobe hits at the end of a phrase (gentle, never faster than the beat)
        '  float strobe=(1.-uCalm)*step(28.,mod(beat,32.))*step(sect,0.5)*exp(-ph*16.)*.55;',
        '  col+=vec3(1.)*strobe*(.4+fog*.6);',
        '',
        // Film-like tone map, vignette, grain
        '  col=vec3(1.)-exp(-col*1.25);',
        '  col=pow(col,vec3(.92));',
        '  vec2 vc=uv-.5;',
        '  col*=1.-.55*dot(vc*vec2(1.1,1.4),vc*vec2(1.1,1.4));',
        '  col+=(hash(gl_FragCoord.xy+fract(t)*91.)-.5)*.012;',
        '  gl_FragColor=vec4(max(col,0.),1.);',
        '}'
    ].join('\n');

    function compile(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            console.warn('[Home lights] shader error', gl.getShaderInfoLog(s));
            return null;
        }
        return s;
    }
    var vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('[Home lights] link error'); return; }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, 'uRes'), uTime = gl.getUniformLocation(prog, 'uTime'),
        uBeat = gl.getUniformLocation(prog, 'uBeat'), uCalm = gl.getUniformLocation(prog, 'uCalm');

    page.classList.add('club-gl-on');

    // Same colour looks as the shader, so the title glow follows the lights
    var LOOK_A = [[255, 15, 133], [13, 158, 255], [255, 107, 10], [158, 41, 255]];
    function glowFor(beat) {
        var look = Math.floor(beat / 32) % 4, next = (look + 1) % 4;
        var m = beat % 32, xf = m < 28 ? 0 : Math.min(1, (m - 28) / 4);
        xf = xf * xf * (3 - 2 * xf);
        var a = LOOK_A[look], b = LOOK_A[next];
        return [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * xf); });
    }

    function calmMode() {
        var tv = document.body && document.body.classList.contains('tv-safe');
        var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        return tv || rm;
    }

    var scale = 0.6, frameTimes = [], start = performance.now(), raf = 0, running = false, lastGlow = '';
    var timeOffset = 0;
    function resize() {
        var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
        var s = Math.min(scale, 1100 / Math.max(w, 1));
        var cw = Math.max(2, Math.round(w * s)), ch = Math.max(2, Math.round(h * s));
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        gl.viewport(0, 0, cw, ch);
    }
    function draw(seconds) {
        resize();
        var beat = seconds * BPM / 60;
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, seconds);
        gl.uniform1f(uBeat, beat);
        gl.uniform1f(uCalm, calmMode() ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        var g = glowFor(beat), pump = Math.exp(-(beat % 1) * 4.5);
        var glow = 'rgba(' + g.join(',') + ',' + (0.55 + 0.4 * pump).toFixed(2) + ')';
        if (glow !== lastGlow) { page.style.setProperty('--club-glow', glow); lastGlow = glow; }
    }
    function frame(now) {
        if (!running) return;
        var seconds = (now - start) / 1000 + timeOffset + (window.__kpClubTimeOffset || 0);
        var t0 = performance.now();
        draw(seconds);
        // Adaptive quality: if frames run slow on this machine, render fewer pixels (the haze is soft anyway)
        frameTimes.push(performance.now() - t0);
        if (frameTimes.length >= 40) {
            var avg = frameTimes.reduce(function (a, b) { return a + b; }, 0) / frameTimes.length;
            frameTimes = [];
            if (avg > 14 && scale > 0.3) scale *= 0.8;
        }
        raf = requestAnimationFrame(frame);
    }
    function startLoop() {
        if (calmMode()) { running = false; cancelAnimationFrame(raf); draw(37.5 + (window.__kpClubTimeOffset || 0)); return; }
        if (running) return;
        running = true;
        raf = requestAnimationFrame(frame);
    }
    function stopLoop() { running = false; cancelAnimationFrame(raf); }

    // Only animate while the home screen is visible
    var visible = false;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            visible = entries[entries.length - 1].isIntersecting;
            if (visible) startLoop(); else stopLoop();
        }).observe(canvas);
    } else {
        startLoop();
    }
    window.addEventListener('resize', function () { if (!running && visible) startLoop(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stopLoop(); else if (visible) startLoop(); });
    // TV-safe mode can be switched while the page is open
    if (document.body && 'MutationObserver' in window) {
        new MutationObserver(function () { if (visible) { stopLoop(); startLoop(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stopLoop(); page.classList.remove('club-gl-on'); });
})();
