import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

let scene, renderer;
let camera;
let info;
let grid;
let estrella,
  Planetas = [],
  Lunas = [];
let atmosferaTierra;
let anillos;
let t0 = 0;
let accglobal = 0.001;
let timestamp;

let nave, naveCam, navePivot;
let keys = {};
let useNaveCam = false;

let sky; // cielo accesible fuera de init

init();
animationLoop();

function init() {
  info = document.createElement("div");
  info.style.position = "absolute";
  info.style.top = "30px";
  info.style.width = "100%";
  info.style.textAlign = "center";
  info.style.color = "#fff";
  info.style.fontWeight = "bold";
  info.style.backgroundColor = "transparent";
  info.style.zIndex = "1";
  info.style.fontFamily = "Monospace";
  info.innerHTML = "SISTEMA SOLAR";
  document.body.appendChild(info);

  // Defino cámara
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(
    80,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 0, 50);

  renderer = new THREE.WebGLRenderer();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);

  let camcontrols = new OrbitControls(camera, renderer.domElement);

  // Rejilla de referencia
  grid = new THREE.GridHelper(60, 60);
  grid.geometry.rotateX(Math.PI / 2);
  grid.position.set(0, 0, 0.05);
  // scene.add(grid);

  // LUZ DEL SOL REAL
  const sunLight = new THREE.PointLight(0xffffff, 2, 1000);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);

  // Luz ambiental suave
  const ambient = new THREE.AmbientLight(0xffffff, 0.15);
  scene.add(ambient);

  // Fondo de estrellas
  sky = FondoNebulosa();

  // Texturas
  const sun_txr = new THREE.TextureLoader().load("src/textures/sun.jpg");

  const mercury_txr = new THREE.TextureLoader().load(
    "/src/textures/mercury.jpg"
  );
  const venus_txr = new THREE.TextureLoader().load("/src/textures/venus.jpg");
  const earth_day = new THREE.TextureLoader().load("/src/textures/earth.jpg");
  const earth_night = new THREE.TextureLoader().load(
    "/src/textures/earth_night.jpg"
  );

  const mars_txr = new THREE.TextureLoader().load("/src/textures/mars.jpg");
  const jupiter_txr = new THREE.TextureLoader().load(
    "/src/textures/jupiter.jpg"
  );
  const saturn_txr = new THREE.TextureLoader().load("/src/textures/saturn.jpg");
  const uranus_txr = new THREE.TextureLoader().load("/src/textures/uranus.jpg");
  const neptune_txr = new THREE.TextureLoader().load(
    "/src/textures/neptune.jpg"
  );

  const luna_txr = new THREE.TextureLoader().load("/src/textures/moon.jpg");
  const make_txr = new THREE.TextureLoader().load("/src/textures/makemake.jpg");

  // Sol (con shader)
  new THREE.TextureLoader().load("src/textures/sun.jpg", function (tex) {
    Estrella(4, tex);
  });

  // Planetas
  Planeta(0.4, 6, 1, 0xb1b1b1, 1.0, 0.85, mercury_txr); // Mercurio
  Planeta(0.5, 10, 0.8, 0xeed39f, 0.95, 0.8, venus_txr); // Venus
  TierraShader(0.6, 14, 0.69, 0.9, 0.75, earth_day, earth_night); // Tierra
  const tierra = Planetas[2];
  atmosferaTierra = Atmosfera(tierra, 0.6 * 1.05);
  Planeta(0.5, 18, 0.6, 0xc1440e, 0.85, 0.7, mars_txr); // Marte
  Planeta(1.65, 23, 0.5, 0xd2b48c, 0.8, 0.65, jupiter_txr); // Júpiter
  Planeta(1.0, 28, 0.43, 0xf5deb3, 0.75, 0.6, saturn_txr); // Saturno
  const saturno = Planetas[5];
  anillos = AnillosSaturnoShader(saturno, 1.3, 2.4);
  Planeta(0.75, 33, 0.4, 0x7fffd4, 0.75, 0.55, uranus_txr); // Urano
  Planeta(0.75, 40, 0.35, 0x4169e1, 0.7, 0.5, neptune_txr); // Neptuno

  Luna(Planetas[2], 0.16, 1.0, 2.0, 0xaaaaaa, 0.8, luna_txr);
  Luna(Planetas[5], 0.2, 1.3, 0.5, 0xbbbbbb, 1, make_txr);

  // Nave
  navePivot = new THREE.Object3D();
  scene.add(navePivot);

  navePivot.position.set(-20, 10, 20);
  navePivot.lookAt(0, 0, 0);

  const naveGeo = new THREE.ConeGeometry(0.5, 1.5, 8);
  const naveMat = new THREE.MeshPhongMaterial({ color: 0x00ffcc });
  nave = new THREE.Mesh(naveGeo, naveMat);

  nave.rotation.x = -Math.PI / 2;
  navePivot.add(nave);

  naveCam = new THREE.PerspectiveCamera(
    80,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );

  navePivot.add(naveCam);
  naveCam.position.set(0, 0.2, -0.9);
  naveCam.lookAt(0, 0, 0);

  //Inicio tiempo
  t0 = Date.now();
}

function Estrella(rad, textura = undefined) {
  const geometry = new THREE.SphereGeometry(rad, 64, 64);

  const uniforms = {
    u_time: { value: 0 },
    u_tex: { value: textura },
    u_intensity: { value: 0.5 },
  };

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float u_time;
    uniform sampler2D u_tex;
    uniform float u_intensity;

    varying vec2 vUv;

    float noise(vec2 p) {
        return sin(p.x) * cos(p.y);
    }

    void main() {

      float t = u_time * 0.4;

      vec2 uv = vUv;
      uv.x += 0.04 * noise(uv * 25.0 + t);
      uv.y += 0.04 * noise(uv * 22.0 + t * 1.2);

      vec4 tex = texture2D(u_tex, uv);

      float brillo = 0.03 + 0.03 * sin(t * 4.0 + uv.x * 8.0);

      vec3 finalColor = tex.rgb * (1.0 + brillo * 0.35);

      finalColor *= u_intensity;

      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
  });

  estrella = new THREE.Mesh(geometry, material);
  estrella.userData.uniforms = uniforms;
  scene.add(estrella);
}

function Planeta(radio, dist, vel, col, f1, f2, texture = undefined) {
  const geom = new THREE.SphereGeometry(radio, 40, 40);
  let material;

  if (texture) {
    texture.needsUpdate = true;
    material = new THREE.MeshPhongMaterial({ map: texture });
  } else {
    material = new THREE.MeshPhongMaterial({ color: col });
  }
  let planeta = new THREE.Mesh(geom, material);
  planeta.userData.dist = dist;
  planeta.userData.speed = vel;
  planeta.userData.f1 = f1;
  planeta.userData.f2 = f2;

  Planetas.push(planeta);
  scene.add(planeta);

  // Órbita
  let curve = new THREE.EllipseCurve(0, 0, dist * f1, dist * f2);
  let points = curve.getPoints(50);
  let geome = new THREE.BufferGeometry().setFromPoints(points);
  let mate = new THREE.LineBasicMaterial({ color: 0xffffff });
  let orbita = new THREE.Line(geome, mate);
  scene.add(orbita);
}

function Luna(planeta, radio, dist, vel, col, angle, texture = undefined) {
  let pivote = new THREE.Object3D();
  pivote.rotation.x = angle;
  planeta.add(pivote);

  let geom = new THREE.SphereGeometry(radio, 10, 10);
  let material;

  if (texture) {
    texture.needsUpdate = true;
    material = new THREE.MeshPhongMaterial({ map: texture });
  } else {
    material = new THREE.MeshPhongMaterial({ color: col });
  }
  let luna = new THREE.Mesh(geom, material);
  luna.userData.dist = dist;
  luna.userData.speed = vel;

  Lunas.push(luna);
  pivote.add(luna);
}

// Bucle de animación
function animationLoop() {
  timestamp = (Date.now() - t0) * accglobal;
  requestAnimationFrame(animationLoop);

  // Mantener el cielo centrado
  if (sky) sky.position.copy(camera.position);

  // ------------------  SOL ------------------
  if (estrella && estrella.userData.uniforms) {
    estrella.userData.uniforms.u_time.value = performance.now() * 0.001;
    estrella.rotation.z += 0.004;
  }

  // ---------- TIERRA ----------
  const tierra = Planetas[2];

  if (tierra) {
    // rotación propia (ajustada a UV estándar)
    tierra.rotation.y += 0.003;

    // posición real del sol en WORLD SPACE
    if (estrella && tierra.material.uniforms) {
      estrella.getWorldPosition(tierra.material.uniforms.u_lightPos.value);
    }

    // atmósfera
    if (atmosferaTierra && atmosferaTierra.userData.uniforms) {
      atmosferaTierra.userData.uniforms.u_viewVector.value.subVectors(
        camera.position,
        atmosferaTierra.getWorldPosition(new THREE.Vector3())
      );

      // sincronizar rotación con la Tierra
      atmosferaTierra.rotation.copy(tierra.rotation);
    }
  }

  if (sky && sky.userData.uniforms) {
    sky.userData.uniforms.u_time.value = performance.now() * 0.001;
  }

  if (anillos && anillos.userData.uniforms) {
    anillos.userData.uniforms.u_time.value = performance.now() * 0.002;
  }
  // ------------------  ÓRBITAS / PLANETAS ------------------
  for (let object of Planetas) {
    object.position.x =
      Math.cos(timestamp * object.userData.speed) *
      object.userData.f1 *
      object.userData.dist;

    object.position.y =
      Math.sin(timestamp * object.userData.speed) *
      object.userData.f2 *
      object.userData.dist;

    // pequeña rotación general, pero evitamos interferir con la Tierra
    if (object !== tierra) {
      object.rotation.z += 0.01;
    }
  }

  // ------------------  LUNAS ------------------
  for (let object of Lunas) {
    object.position.x =
      Math.cos(timestamp * object.userData.speed) * object.userData.dist;
    object.position.y =
      Math.sin(timestamp * object.userData.speed) * object.userData.dist;
  }

  // ------------------  NAVE ------------------
  updateNave();

  // ------------------  CÁMARA ------------------
  if (useNaveCam) {
    nave.visible = false;
    renderer.render(scene, naveCam);
  } else {
    nave.visible = true;
    renderer.render(scene, camera);
  }
}

document.addEventListener("keypress", (e) => {
  if (e.code === "KeyC") {
    useNaveCam = !useNaveCam;
  }
});

document.addEventListener("keydown", (e) => (keys[e.code] = true));
document.addEventListener("keyup", (e) => (keys[e.code] = false));

function updateNave() {
  const speed = 0.05;
  const rotSpeed = 0.02;
  if (useNaveCam && navePivot) {
    if (keys["ArrowLeft"]) navePivot.rotation.y -= rotSpeed;
    if (keys["ArrowRight"]) navePivot.rotation.y += rotSpeed;
    if (keys["ArrowUp"]) navePivot.rotation.x += rotSpeed;
    if (keys["ArrowDown"]) navePivot.rotation.x -= rotSpeed;

    if (keys["KeyW"]) navePivot.translateZ(speed);
    if (keys["KeyS"]) navePivot.translateZ(-speed);
    if (keys["KeyA"]) navePivot.rotation.z += rotSpeed;
    if (keys["KeyD"]) navePivot.rotation.z -= rotSpeed;
  }
}

// Atmósfera corregida (normales en world space)
function Atmosfera(planeta, radio) {
  const geometry = new THREE.SphereGeometry(radio, 64, 64);

  const uniforms = {
    u_viewVector: { value: new THREE.Vector3() },
  };

  const vertexShader = `
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    void main() {
      vNormal = normalize(mat3(modelMatrix) * normal);
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPos.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `;

  const fragmentShader = `
    uniform vec3 u_viewVector;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {
      float fresnel = dot(normalize(vNormal), normalize(u_viewVector));
      fresnel = 1.0 - fresnel;
      fresnel = pow(fresnel, 3.0);

      vec3 atmosphereColor = vec3(0.3, 0.5, 1.0) * fresnel;

      gl_FragColor = vec4(atmosphereColor, fresnel * 0.8);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: false,
  });

  const atm = new THREE.Mesh(geometry, material);

  planeta.add(atm);
  atm.position.set(0, 0, 0);

  atm.userData.uniforms = uniforms;

  return atm;
}

// Shader de la Tierra (día/noche) corregido
function TierraShader(radio, dist, vel, f1, f2, texDay, texNight) {
  const geometry = new THREE.SphereGeometry(radio, 64, 64);

  const uniforms = {
    u_day: { value: texDay },
    u_night: { value: texNight },
    u_lightPos: { value: new THREE.Vector3() },
    u_ambient: { value: 0.15 }, // <-- compensación nocturna
  };

  const vertexShader = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {
      vUv = uv;
      vNormal = normalize(mat3(modelMatrix) * normal);
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPos.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `;

  const fragmentShader = `
    uniform sampler2D u_day;
    uniform sampler2D u_night;
    uniform vec3 u_lightPos;
    uniform float u_ambient;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vWorldPos;

    void main() {

        vec3 lightDir = normalize(u_lightPos - vWorldPos);

        float NdotL = dot(normalize(vNormal), lightDir);

        float day = clamp(NdotL, 0.0, 1.0);
        float night = 1.0 - day;

        vec3 colDay = texture2D(u_day, vUv).rgb;
        vec3 colNight = texture2D(u_night, vUv).rgb;

        // mezcla suave día/noche
        vec3 finalColor = colDay * day + colNight * night;

        // luz ambiental mínima para que nunca se vea negro
        finalColor = mix(finalColor, colDay * 0.3, u_ambient * night);

        gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
  });

  const planeta = new THREE.Mesh(geometry, material);

  planeta.userData.dist = dist;
  planeta.userData.speed = vel;
  planeta.userData.f1 = f1;
  planeta.userData.f2 = f2;

  Planetas.push(planeta);
  scene.add(planeta);
}

function FondoNebulosa() {
  const geometry = new THREE.SphereGeometry(500, 64, 64);

  const uniforms = {
    u_time: { value: 0.0 },
  };

  const vertexShader = `
    varying vec3 vPos;
    void main() {
      vPos = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    varying vec3 vPos;
    uniform float u_time;

    // Simplex Noise 3D (versión reducida)
    float noise(vec3 p){
        return sin(p.x*3.1 + u_time*0.02) *
               sin(p.y*2.7 + u_time*0.015) *
               sin(p.z*4.3 + u_time*0.01);
    }

    void main() {
      vec3 p = normalize(vPos) * 2.0;

      float n = noise(p * 2.0);
      float n2 = noise(p * 3.5 + 10.0);

      float mixVal = smoothstep(-0.3, 0.6, n + n2 * 0.5);

      vec3 col1 = vec3(0.05, 0.02, 0.10); // violeta oscuro
      vec3 col2 = vec3(0.4, 0.1, 0.6);   // púrpura
      vec3 col3 = vec3(0.8, 0.2, 0.9);   // rosa brillante

      vec3 color = mix(col1, col2, mixVal);
      color = mix(color, col3, pow(mixVal, 3.0));

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
  });

  const sky = new THREE.Mesh(geometry, material);
  sky.userData.uniforms = uniforms;

  scene.add(sky);
  return sky;
}

function AnillosSaturnoShader(planeta, innerRadius, outerRadius) {
  const segments = 128;
  const geometry = new THREE.BufferGeometry();

  const positions = [];
  const uvs = [];

  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;

    const cos = Math.cos(t);
    const sin = Math.sin(t);

    positions.push(innerRadius * cos, 0, innerRadius * sin);
    uvs.push(0, i / segments);

    positions.push(outerRadius * cos, 0, outerRadius * sin);
    uvs.push(1, i / segments);
  }

  const indices = [];
  for (let i = 0; i < segments * 2; i += 2) {
    indices.push(i, i + 1, i + 2);
    indices.push(i + 1, i + 3, i + 2);
  }

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  const uniforms = { u_time: { value: 0 } };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying float vRadius;
      void main(){
        vRadius = length(position.xz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `,
    fragmentShader: `
      varying float vRadius;
      uniform float u_time;

      float noise(float x){ return fract(sin(x*12.9898)*43758.5453); }

      void main(){
        float t = (vRadius - ${innerRadius}) / (${outerRadius - innerRadius});

        float bands = sin(vRadius * 45.0 + u_time) * 0.4 + 0.5;
        float grain = noise(vRadius * 200.0);

        vec3 base = mix(vec3(0.85,0.78,0.66), vec3(0.65,0.55,0.45), t);

        vec3 color = base + bands * 0.05 + grain * 0.04;

        gl_FragColor = vec4(color, 0.9 * (1.0 - t));
      }
    `,
    side: THREE.DoubleSide,
    transparent: true,
  });

  const rings = new THREE.Mesh(geometry, material);

  // CORREGIDO: solo una inclinación
  rings.rotation.x = Math.PI / 2;
  rings.rotation.z = THREE.MathUtils.degToRad(26.7);

  planeta.add(rings);
  rings.userData.uniforms = uniforms;

  return rings;
}
