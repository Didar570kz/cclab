
import * as THREE from "three";

// ==================================================
// BATYS SILA — FACE-FIRST 3D LION FILTER
// Face tracking: PRIMARY
// Body tracking: OPTIONAL
// Three.js + ml5.js
// ==================================================

const video = document.getElementById("camera");
const status = document.getElementById("status");

const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;

// Three.js
let scene, camera, renderer;

// Character
let lion;
let head;
let mane;
let face;
let mouth;
let tongue;
let sunglasses;
let body;
let leftArm, rightArm;
let flag;

// AI models
let faceModel;
let bodyModel;

let faces = [];
let poses = [];

let faceModelReady = false;
let bodyModelReady = false;
let initialized = false;

// Tracking
let faceVisible = false;
let bodyVisible = false;

let lastFaceTime = 0;
let lastBodyTime = 0;

const FACE_TIMEOUT = 1200;
const BODY_TIMEOUT = 1200;

// Smooth tracking
let faceX = 0;
let faceY = 0;
let faceScale = 1;
let faceRoll = 0;

let targetX = 0;
let targetY = 0;
let targetScale = 1;
let targetRoll = 0;

let mouthAmount = 0;
let smileAmount = 0;

let fur = [];

let viewWidth = 16;
let viewHeight = 9;


// ==================================================
// INITIALIZATION
// ==================================================

async function init() {

  try {

    statusMessage(
      "Starting camera...",
      "Allow camera access to continue."
    );

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        facingMode: "user"
      },
      audio: false
    });

    video.srcObject = stream;

    await video.play();

    createScene();

    createBackground();

    createLion();

    createFlag();

    statusMessage(
      "Loading face tracking...",
      "Your face controls the lion."
    );

    // FACE MODEL IS THE PRIORITY
    faceModel = await ml5.faceMesh({
      maxFaces: 1
    });

    faceModelReady = true;

    faceModel.detectStart(video, results => {

      faces = results;

      if (faces.length > 0) {
        lastFaceTime = performance.now();
      }

    });

    // BODY MODEL IS OPTIONAL
    try {

      bodyModel = await ml5.bodyPose();

      bodyModelReady = true;

      bodyModel.detectStart(video, results => {

        poses = results;

        if (poses.length > 0) {
          lastBodyTime = performance.now();
        }

      });

    } catch (error) {

      console.warn(
        "Body tracking unavailable. Face tracking will continue.",
        error
      );

      bodyModelReady = false;

    }

    initialized = true;

    animate();

  } catch (error) {

    console.error(error);

    statusMessage(
      "Camera or model error",
      error.message
    );

  }

}


// ==================================================
// STATUS MESSAGE
// ==================================================

function statusMessage(title, message) {

  status.innerHTML = `
    <strong>${title}</strong>
    <small>${message}</small>
  `;

}


// ==================================================
// SCENE
// ==================================================

function createScene() {

  scene = new THREE.Scene();

  scene.background = new THREE.Color(0x080b19);

  camera = new THREE.OrthographicCamera(
    -8, 8, 4.5, -4.5, 0.1, 100
  );

  camera.position.set(0, 0, 20);

  renderer = new THREE.WebGLRenderer({
    antialias: true
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  document.body.appendChild(renderer.domElement);

  updateCameraSize();

  // Lighting
  scene.add(
    new THREE.AmbientLight(0xffffff, 2)
  );

  const keyLight = new THREE.DirectionalLight(
    0xffd2a0,
    3
  );

  keyLight.position.set(-4, 6, 8);
  scene.add(keyLight);

  const blueLight = new THREE.PointLight(
    0x367dff,
    35
  );

  blueLight.position.set(5, 2, 5);
  scene.add(blueLight);

  const rimLight = new THREE.PointLight(
    0xff9b42,
    30
  );

  rimLight.position.set(-5, 3, -3);
  scene.add(rimLight);

}


// ==================================================
// RESPONSIVE CAMERA
// ==================================================

function updateCameraSize() {

  const aspect =
    window.innerWidth / window.innerHeight;

  viewHeight = 9;
  viewWidth = viewHeight * aspect;

  camera.left = -viewWidth / 2;
  camera.right = viewWidth / 2;
  camera.top = viewHeight / 2;
  camera.bottom = -viewHeight / 2;

  camera.updateProjectionMatrix();

  if (renderer) {
    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );
  }

}


// ==================================================
// BACKGROUND
// ==================================================

function createBackground() {

  // Stars
  for (let i = 0; i < 150; i++) {

    const star = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 8, 8),

      new THREE.MeshBasicMaterial({
        color: 0x7896d9,
        transparent: true,
        opacity: 0.4
      })
    );

    star.position.set(
      (Math.random() - 0.5) * viewWidth * 1.5,
      (Math.random() - 0.5) * 12,
      -5
    );

    scene.add(star);

  }

  // BATYS SILA text
  const canvas = document.createElement("canvas");

  canvas.width = 1800;
  canvas.height = 400;

  const ctx = canvas.getContext("2d");

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "bold 220px Arial";

  ctx.fillStyle = "#526fae";
  ctx.shadowColor = "#477dff";
  ctx.shadowBlur = 35;

  ctx.fillText("BATYS SILA", 900, 200);

  const texture = new THREE.CanvasTexture(canvas);

  const text = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 3.33),

    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    })
  );

  text.position.set(0, 3.4, -4);

  scene.add(text);

}


// ==================================================
// LION CHARACTER
// ==================================================

function createLion() {

  lion = new THREE.Group();

  scene.add(lion);

  // HEAD
  head = new THREE.Group();

  lion.add(head);

  createMane();
  createFace();
  createFur();

  // OPTIONAL BODY
  body = new THREE.Group();

  lion.add(body);

  createJacket();

  leftArm = createLimb(0.25);
  rightArm = createLimb(0.25);

  body.add(leftArm);
  body.add(rightArm);

  // Hide body until shoulders are detected
  body.visible = false;

  // Head remains independent of body
  head.position.set(0, 0, 0);

  // Start hidden until a face is detected
  lion.visible = false;

}


// ==================================================
// MANE
// ==================================================

function createMane() {

  mane = new THREE.Group();

  head.add(mane);

  const mainMane = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 48, 40),

    new THREE.MeshStandardMaterial({
      color: 0x934719,
      roughness: 0.95
    })
  );

  mainMane.scale.set(1.1, 1.12, 0.78);

  mane.add(mainMane);

  // Mane tufts
  for (let i = 0; i < 28; i++) {

    const angle = i / 28 * Math.PI * 2;

    const tuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.8, 8),

      new THREE.MeshStandardMaterial({
        color: i % 2 === 0
          ? 0xc87835
          : 0xa95422,

        roughness: 1
      })
    );

    tuft.position.set(
      Math.cos(angle) * 1.4,
      Math.sin(angle) * 1.4,
      0
    );

    tuft.rotation.z = angle - Math.PI / 2;

    mane.add(tuft);

  }

}


// ==================================================
// FUR
// ==================================================

function createFur() {

  const materials = [
    new THREE.MeshStandardMaterial({
      color: 0xd28b43,
      roughness: 1
    }),

    new THREE.MeshStandardMaterial({
      color: 0xa65b29,
      roughness: 1
    })
  ];

  for (let i = 0; i < 180; i++) {

    const angle = Math.random() * Math.PI * 2;

    const vertical =
      Math.random() * Math.PI - Math.PI / 2;

    const x = Math.cos(vertical) * Math.cos(angle);
    const y = Math.sin(vertical);
    const z = Math.cos(vertical) * Math.sin(angle);

    const strand = new THREE.Mesh(
      new THREE.ConeGeometry(
        0.025,
        0.2 + Math.random() * 0.22,
        5
      ),

      materials[i % 2]
    );

    strand.position.set(
      x * 1.5,
      y * 1.5,
      z * 1.1
    );

    strand.lookAt(
      x * 3,
      y * 3,
      z * 3
    );

    mane.add(strand);

    fur.push({
      mesh: strand,
      phase: Math.random() * Math.PI * 2,
      strength: 0.4 + Math.random() * 0.8,
      original: strand.rotation.clone()
    });

  }

}


// ==================================================
// FACE
// ==================================================

function createFace() {

  face = new THREE.Group();

  head.add(face);

  // Lion face
  const faceShape = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 40, 32),

    new THREE.MeshStandardMaterial({
      color: 0xffc17d,
      roughness: 0.85
    })
  );

  faceShape.scale.set(0.85, 1, 0.7);
  faceShape.position.z = 0.65;

  face.add(faceShape);

  // Ears
  for (const side of [-1, 1]) {

    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 24, 20),

      new THREE.MeshStandardMaterial({
        color: 0xe99b5e
      })
    );

    ear.position.set(
      side * 0.9,
      0.55,
      0.6
    );

    face.add(ear);

  }

  // Muzzle
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 32, 24),

    new THREE.MeshStandardMaterial({
      color: 0xffe3c5
    })
  );

  muzzle.scale.set(1.3, 0.65, 0.75);

  muzzle.position.set(0, -0.35, 1.2);

  face.add(muzzle);

  // Nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 24, 20),

    new THREE.MeshStandardMaterial({
      color: 0x482b31
    })
  );

  nose.scale.set(1.2, 0.75, 0.7);

  nose.position.set(0, -0.12, 1.56);

  face.add(nose);

  // Mouth
  mouth = new THREE.Group();

  mouth.position.set(0, -0.58, 1.55);

  face.add(mouth);

  const mouthInside = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 20),

    new THREE.MeshStandardMaterial({
      color: 0x55121c
    })
  );

  mouthInside.scale.set(1.1, 0.15, 0.4);

  mouth.add(mouthInside);

  tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 20, 16),

    new THREE.MeshStandardMaterial({
      color: 0xe85c76
    })
  );

  tongue.scale.set(1, 0.4, 0.4);
  tongue.position.set(0, -0.1, 0.1);

  mouth.add(tongue);

  createSunglasses();

}


// ==================================================
// SUNGLASSES
// ==================================================

function createSunglasses() {

  sunglasses = new THREE.Group();

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x080b13,
    roughness: 0.2,
    metalness: 0.4
  });

  const lensMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x101d36,
    roughness: 0.12,
    metalness: 0.4,
    clearcoat: 1
  });

  for (const side of [-1, 1]) {

    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.48, 0.12),
      lensMaterial
    );

    lens.position.set(side * 0.43, 0.35, 1.4);

    sunglasses.add(lens);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.55, 0.08),
      frameMaterial
    );

    frame.position.copy(lens.position);
    frame.position.z -= 0.06;

    sunglasses.add(frame);

  }

  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.09, 0.12),
    frameMaterial
  );

  bridge.position.set(0, 0.35, 1.4);

  sunglasses.add(bridge);

  for (const side of [-1, 1]) {

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.07, 0.08),
      frameMaterial
    );

    arm.position.set(side * 1.05, 0.35, 0.95);

    sunglasses.add(arm);

  }

  face.add(sunglasses);

}


// ==================================================
// JACKET — OPTIONAL BODY
// ==================================================

function createJacket() {

  const navy = new THREE.MeshStandardMaterial({
    color: 0x101832,
    roughness: 0.85
  });

  const white = new THREE.MeshStandardMaterial({
    color: 0xf0f1f5
  });

  const torso = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 32),
    navy
  );

  torso.scale.set(1.15, 1.45, 0.55);

  torso.position.y = -2.15;

  body.add(torso);

  // Zipper
  const zipper = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 2.3, 0.035),

    new THREE.MeshStandardMaterial({
      color: 0xb7c0d0,
      metalness: 0.7
    })
  );

  zipper.position.set(0, -2.15, 0.56);

  body.add(zipper);

  // Jacket stripes
  for (const y of [-3.2, -3.05]) {

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.05, 0.05),
      white
    );

    stripe.position.set(0, y, 0.54);

    body.add(stripe);

  }

  // Collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.08, 12, 48),
    white
  );

  collar.position.set(0, -0.95, 0.4);

  body.add(collar);

}


// ==================================================
// ARMS
// ==================================================

function createLimb(thickness) {

  const group = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: 0x101832,
    roughness: 0.8
  });

  const limb = new THREE.Mesh(
    new THREE.CylinderGeometry(
      thickness,
      thickness * 0.85,
      1,
      16
    ),
    material
  );

  group.add(limb);

  return group;

}


function updateLimb(group, x1, y1, x2, y2) {

  const start = new THREE.Vector3(x1, y1, 0);
  const end = new THREE.Vector3(x2, y2, 0);

  const direction = new THREE.Vector3()
    .subVectors(end, start);

  const length = direction.length();

  group.children[0].position.copy(
    start.clone().add(end).multiplyScalar(0.5)
  );

  group.children[0].scale.y = length;

  group.children[0].quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );

}


// ==================================================
// FLAG
// ==================================================

function createFlag() {

  const canvas = document.createElement("canvas");

  canvas.width = 600;
  canvas.height = 300;

  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#00AFCA";
  ctx.fillRect(0, 0, 600, 300);

  // Sun
  ctx.fillStyle = "#FFD700";

  ctx.beginPath();
  ctx.arc(300, 105, 43, 0, Math.PI * 2);
  ctx.fill();

  // Sun rays
  for (let i = 0; i < 32; i++) {

    const angle = i * Math.PI / 16;

    ctx.beginPath();

    ctx.moveTo(
      300 + Math.cos(angle) * 48,
      105 + Math.sin(angle) * 48
    );

    ctx.lineTo(
      300 + Math.cos(angle) * 62,
      105 + Math.sin(angle) * 62
    );

    ctx.strokeStyle = "#FFD700";
    ctx.lineWidth = 5;
    ctx.stroke();

  }

  // Simplified eagle
  ctx.fillStyle = "#FFD700";

  ctx.beginPath();
  ctx.moveTo(300, 175);
  ctx.lineTo(265, 140);
  ctx.lineTo(190, 150);
  ctx.lineTo(255, 180);
  ctx.lineTo(280, 170);
  ctx.lineTo(300, 195);
  ctx.lineTo(320, 170);
  ctx.lineTo(345, 180);
  ctx.lineTo(410, 150);
  ctx.lineTo(335, 140);
  ctx.closePath();
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);

  flag = new THREE.Group();

  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.8),

    new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide
    })
  );

  flag.add(cloth);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1, 12),

    new THREE.MeshStandardMaterial({
      color: 0xe6e6e6,
      metalness: 0.6
    })
  );

  pole.position.x = -0.85;

  flag.add(pole);

  flag.visible = false;

  scene.add(flag);

}


// ==================================================
// FACE LANDMARK HELPERS
// ==================================================

function landmark(points, index) {

  if (!points || !points[index]) return null;

  const p = points[index];

  if (
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.y)
  ) return null;

  return p;

}


function distance2D(a, b) {

  return Math.hypot(
    a.x - b.x,
    a.y - b.y
  );

}


// ==================================================
// FACE TRACKING — MOST IMPORTANT FUNCTION
// ==================================================

function updateFaceTracking() {

  const now = performance.now();

  // Check if face is still being detected
  if (
    !faceModelReady ||
    !faces ||
    faces.length === 0 ||
    now - lastFaceTime > FACE_TIMEOUT
  ) {

    faceVisible = false;
    return;

  }

  const points = faces[0].keypoints;

  if (!points || points.length < 292) {

    faceVisible = false;
    return;

  }

  // Face boundaries
  const leftSide = landmark(points, 234);
  const rightSide = landmark(points, 454);

  const forehead = landmark(points, 10);
  const chin = landmark(points, 152);

  // Mouth landmarks
  const upperLip = landmark(points, 13);
  const lowerLip = landmark(points, 14);

  const leftMouth = landmark(points, 61);
  const rightMouth = landmark(points, 291);

  // Eye landmarks for head rotation
  const leftEye = landmark(points, 33);
  const rightEye = landmark(points, 263);

  if (
    !leftSide ||
    !rightSide ||
    !forehead ||
    !chin ||
    !upperLip ||
    !lowerLip ||
    !leftEye ||
    !rightEye
  ) {

    faceVisible = false;
    return;

  }

  // Face center
  const centerX = (leftSide.x + rightSide.x) / 2;

  const centerY = (forehead.y + chin.y) / 2;

  // Face dimensions
  const faceWidth = distance2D(leftSide, rightSide);

  const faceHeight = distance2D(forehead, chin);

  if (faceWidth < 25 || faceHeight < 35) {

    faceVisible = false;
    return;

  }

  // ==========================================
  // POSITION
  // ==========================================

  // Mirror X for selfie behavior
  targetX =
    (0.5 - centerX / VIDEO_WIDTH) * viewWidth;

  targetY =
    (0.5 - centerY / VIDEO_HEIGHT) * viewHeight;

  // ==========================================
  // SIZE
  // ==========================================

  // Character size is controlled ONLY by face size.
  // No shoulder measurements involved.

  const faceWorldWidth =
    (faceWidth / VIDEO_WIDTH) * viewWidth;

  targetScale = THREE.MathUtils.clamp(
    faceWorldWidth / 3.4,
    0.55,
    1.75
  );

  // ==========================================
  // HEAD ROTATION
  // ==========================================

  // Roll based on eye line
  const eyeAngle = Math.atan2(
    rightEye.y - leftEye.y,
    rightEye.x - leftEye.x
  );

  targetRoll = -eyeAngle;

  // ==========================================
  // MOUTH OPENING
  // ==========================================

  const mouthDistance = distance2D(
    upperLip,
    lowerLip
  );

  const mouthRatio = mouthDistance /
    Math.max(faceHeight, 1);

  const newMouth = THREE.MathUtils.clamp(
    (mouthRatio - 0.015) * 18,
    0,
    1
  );

  mouthAmount = THREE.MathUtils.lerp(
    mouthAmount,
    newMouth,
    0.35
  );

  // ==========================================
  // SMILE
  // ==========================================

  if (leftMouth && rightMouth) {

    const smileWidth = distance2D(
      leftMouth,
      rightMouth
    );

    const smileRatio = smileWidth /
      Math.max(faceWidth, 1);

    const newSmile = THREE.MathUtils.clamp(
      (smileRatio - 0.32) * 7,
      0,
      1
    );

    smileAmount = THREE.MathUtils.lerp(
      smileAmount,
      newSmile,
      0.25
    );

  }

  faceVisible = true;

}


// ==================================================
// OPTIONAL BODY TRACKING
// ==================================================

function updateOptionalBody() {

  const now = performance.now();

  if (
    !bodyModelReady ||
    !poses ||
    poses.length === 0 ||
    now - lastBodyTime > BODY_TIMEOUT
  ) {

    bodyVisible = false;
    body.visible = false;
    return;

  }

  const kp = poses[0].keypoints;

  const getBodyPoint = index => {

    const p = kp[index];

    if (!p) return null;

    const confidence =
      p.confidence ?? p.score ?? 0;

    if (
      confidence < 0.2 ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.y)
    ) return null;

    return p;

  };

  const ls = getBodyPoint(5);
  const rs = getBodyPoint(6);

  // Both shoulders must be visible
  if (!ls || !rs) {

    bodyVisible = false;
    body.visible = false;
    return;

  }

  const shoulderWidth = distance2D(ls, rs);

  if (shoulderWidth < 35) {

    bodyVisible = false;
    body.visible = false;
    return;

  }

  // The body appears BELOW the face.
  // It does not control head position or size.

  const relativeWidth = THREE.MathUtils.clamp(
    shoulderWidth / 180,
    0.65,
    1.4
  );

  body.scale.set(
    relativeWidth,
    relativeWidth,
    relativeWidth
  );

  body.position.set(
    0,
    -2.35,
    0
  );

  // Optional arm tracking
  const leftElbow = getBodyPoint(7);
  const rightElbow = getBodyPoint(8);

  const leftWrist = getBodyPoint(9);
  const rightWrist = getBodyPoint(10);

  if (leftElbow && leftWrist) {

    const ex = (0.5 - leftElbow.x / VIDEO_WIDTH) *
      viewWidth;

    const ey = (0.5 - leftElbow.y / VIDEO_HEIGHT) *
      viewHeight;

    const wx = (0.5 - leftWrist.x / VIDEO_WIDTH) *
      viewWidth;

    const wy = (0.5 - leftWrist.y / VIDEO_HEIGHT) *
      viewHeight;

    updateLimb(
      leftArm,
      ex - targetX,
      ey - targetY - 2.35,
      wx - targetX,
      wy - targetY - 2.35
    );

  }

  if (rightElbow && rightWrist) {

    const ex = (0.5 - rightElbow.x / VIDEO_WIDTH) *
      viewWidth;

    const ey = (0.5 - rightElbow.y / VIDEO_HEIGHT) *
      viewHeight;

    const wx = (0.5 - rightWrist.x / VIDEO_WIDTH) *
      viewWidth;

    const wy = (0.5 - rightWrist.y / VIDEO_HEIGHT) *
      viewHeight;

    updateLimb(
      rightArm,
      ex - targetX,
      ey - targetY - 2.35,
      wx - targetX,
      wy - targetY - 2.35
    );

  }

  bodyVisible = true;
  body.visible = true;

}


// ==================================================
// FLAG — USE BODY WRIST LANDMARKS
// ==================================================

function updateFlag() {

  if (!bodyVisible || !poses.length) {

    flag.visible = false;
    return;

  }

  const kp = poses[0].keypoints;

  const leftShoulder = kp[5];
  const rightShoulder = kp[6];

  const leftWrist = kp[9];
  const rightWrist = kp[10];

  const confidence = p =>
    p ? (p.confidence ?? p.score ?? 0) : 0;

  let wrist = null;
  let shoulder = null;

  if (
    leftWrist &&
    leftShoulder &&
    confidence(leftWrist) > 0.2 &&
    confidence(leftShoulder) > 0.2 &&
    leftWrist.y < leftShoulder.y
  ) {

    wrist = leftWrist;
    shoulder = leftShoulder;

  } else if (
    rightWrist &&
    rightShoulder &&
    confidence(rightWrist) > 0.2 &&
    confidence(rightShoulder) > 0.2 &&
    rightWrist.y < rightShoulder.y
  ) {

    wrist = rightWrist;
    shoulder = rightShoulder;

  }

  if (!wrist || !shoulder) {

    flag.visible = false;
    return;

  }

  const x =
    (0.5 - wrist.x / VIDEO_WIDTH) * viewWidth;

  const y =
    (0.5 - wrist.y / VIDEO_HEIGHT) * viewHeight;

  flag.visible = true;

  flag.position.set(
    x,
    y + 0.5,
    3
  );

  flag.rotation.z =
    Math.sin(performance.now() * 0.003) * 0.1;

}


// ==================================================
// ANIMATION
// ==================================================

function animate() {

  requestAnimationFrame(animate);

  const time = performance.now() * 0.001;

  updateFaceTracking();

  // FACE IS THE ONLY REQUIREMENT
  if (faceVisible) {

    lion.visible = true;

    // Smooth face following
    faceX = THREE.MathUtils.lerp(
      faceX,
      targetX,
      0.3
    );

    faceY = THREE.MathUtils.lerp(
      faceY,
      targetY,
      0.3
    );

    faceScale = THREE.MathUtils.lerp(
      faceScale,
      targetScale,
      0.25
    );

    faceRoll = THREE.MathUtils.lerp(
      faceRoll,
      targetRoll,
      0.2
    );

    // Head follows face
    lion.position.set(
      faceX,
      faceY,
      0
    );

    lion.scale.setScalar(faceScale);

    head.rotation.z = faceRoll;

    // Mouth movement
    mouth.scale.y = 0.4 + mouthAmount * 2.5;

    tongue.position.y =
      -0.1 - mouthAmount * 0.12;

    // Smile
    face.position.y = smileAmount * 0.09;

    // Fur movement
    for (const strand of fur) {

      const movement =
        Math.sin(time * 5 + strand.phase) *
        0.04 *
        strand.strength;

      strand.mesh.rotation.x =
        strand.original.x + movement;

      strand.mesh.rotation.z =
        strand.original.z + movement * 0.7;

    }

    // Mane breathing
    mane.scale.set(
      1 + Math.sin(time * 2) * 0.008,
      1 + Math.cos(time * 2) * 0.008,
      1
    );

    // Body tracking is optional
    updateOptionalBody();

    // Flag is optional too
    updateFlag();

    if (bodyVisible) {

      statusMessage(
        "🦁 BATYS SILA",
        "Face and body tracking active. Raise your hand for 🇰🇿"
      );

    } else {

      statusMessage(
        "🦁 BATYS SILA",
        "Face tracking active. Move back if you want the full body."
      );

    }

  } else {

    // No face = no lion
    lion.visible = false;
    flag.visible = false;

    body.visible = false;

    mouthAmount = THREE.MathUtils.lerp(
      mouthAmount,
      0,
      0.1
    );

    smileAmount = THREE.MathUtils.lerp(
      smileAmount,
      0,
      0.1
    );

    const now = performance.now();

    if (!faceModelReady) {

      statusMessage(
        "Loading face tracking...",
        "Please wait."
      );

    } else if (
      now - lastFaceTime > FACE_TIMEOUT &&
      faces.length === 0
    ) {

      statusMessage(
        "🔎 Looking for you...",
        "Stand in front of the camera and make sure your face is visible."
      );

    } else {

      statusMessage(
        "📷 Adjust your position",
        "Move closer, face the camera and keep your face visible."
      );

    }

  }

  renderer.render(scene, camera);

}


// ==================================================
// RESIZE
// ==================================================

window.addEventListener("resize", () => {

  updateCameraSize();

});


// ==================================================
// START
// ==================================================

init();
