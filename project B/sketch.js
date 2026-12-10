let boat = [
  [135, 220, 200, 150, 200, 215],
  [265, 220, 200, 150, 200, 215],
  [40, 180, 200, 215, 120, 260],
  [360, 180, 200, 215, 280, 260],
  [120, 260, 200, 215, 280, 260],
  [40, 180, 151, 204, 167, 185],
  [360, 180, 249, 204, 233, 185],
];

let centerX = 200;
let centerY = 205;

let smallBoats = [
  "Saw a stray cat knocked out on a warm scooter seat outside FamilyMart today. Someone even left it a little sausage. - Indira",
  "Funny how a whole subway car goes dead silent the second a baby falls asleep in someone's arms lol - Yussuf",
  "Watched a delivery guy pull over mid-rush just to stare at the sunset over the Huangpu River for like 5 mins... ngl he made me slow down too. - Ramazan",
  "Got two free mandarins at a tiny fruit stand tonight just because it was closing time. Nicest guy ever and they were super sweet! - Aselya",
  "It rained super hard for like ten mins and now the whole street smells like wet pavement and trees. honestly my favorite smell. - Kairat",
];

let bigBoats = [
  "Is true love actually real, or is it just chemicals in our brain? - Nikolai",
  "What was the actual point of all our suffering and hard work? - Atai",
  "Is there actually a meaning to life, or are we just making it up? - Alina.",
]; 

let boats = [];
let icebergs = [];
let waveClock = 0;

let readingTime = false;
let paperState = "";
let triggeredBoat = null;
let boatIsSunken = false;
let boatOriginalX = 0;
let boatOriginalY = 0;
let paperX = 0;
let paperY = 0;
let paperSize = 0.25;
let paperTime = 0;

let endingSlide = false;
let blackAlpha = 0;

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont("monospace");

  let boatPair = [];
  for (let i = 0; i < 5; i++) {
    boatPair.push({
      size: 0.375,
      isBig: false,
      message: smallBoats[i],
    });
  }
  for (let i = 0; i < 3; i++) {
    boatPair.push({
      size: 0.525,
      isBig: true,
      message: bigBoats[i],
    });
  }

  boatPair = shuffle(boatPair);

  let spacing = height / 9;
  let bigBoatNumber = 0;

  for (let i = 0; i < 8; i++) {
    let item = boatPair[i];
    let halfWidth = (320 * item.size) / 2;
    let laneY = spacing * (i + 1);

    let boatSpeed = 0;
    if (item.isBig) {
      boatSpeed = random(0.6, 1.0);
    } else {
      boatSpeed = random(1.4, 2.2);
    }

    let newBoat = {
      boatSize: item.size,
      isBig: item.isBig,
      message: item.message,
      halfWidth: halfWidth,
      perfectX: halfWidth,
      actualX: halfWidth,
      speed: boatSpeed,
      laneY: laneY,
      currentY: laneY,
      pulling: false,
      holdTime: 0,
      finished: false,
      sinking: false,
      sunken: false,
      sinkAmount: 0,
      hidden: false,
      waveOffset: random(1000),
    };

    boats.push(newBoat);

    if (item.isBig) {
      let newIceberg = {
        targetBoat: newBoat,
        x: width + 140 + bigBoatNumber * 260,
        y: laneY,
        speedX: -2.3,
        scale: 0.58,
        hitBoat: false,
        visible: true,
      };
      icebergs.push(newIceberg);
      bigBoatNumber = bigBoatNumber + 1;
    }
  }
}

function draw() {
  background(10, 18, 32);

  drawTimeline();

  if (readingTime) {
    drawEverythingFrozen();
    updateAndDrawPaper();
    return;
  }

  if (endingSlide) {
    drawEverythingFrozen();
    drawEndingScreen();
    return;
  }

  waveClock = waveClock + 0.05;

  let finishedCount = 0;

  for (let i = 0; i < boats.length; i++) {
    let b = boats[i];
    let leftLimit = b.halfWidth;
    let rightLimit = width - b.halfWidth;

    if (b.finished || b.sunken) {
      finishedCount = finishedCount + 1;
    }

    if (b.sinking) {
      let bottomY = height - 45;
      b.actualX = b.actualX + 0.35;
      b.currentY = b.currentY + 1.35;

      let totalDistance = bottomY - b.laneY;
      let traveledDistance = b.currentY - b.laneY;
      b.sinkAmount = constrain(traveledDistance / totalDistance, 0, 1);

      if (b.currentY >= bottomY) {
        b.currentY = bottomY;
        b.sinking = false;
        b.sunken = true;
        b.sinkAmount = 1;
        openPaper(b, true);
      }
    } else if (!b.finished && !b.sunken) {
      b.perfectX = b.perfectX + b.speed;

      if (!b.isBig && b.perfectX >= rightLimit) {
        b.perfectX = rightLimit;
        b.actualX = rightLimit;
        b.finished = true;
        b.pulling = false;
        openPaper(b, false);
      }

      if (b.pulling) {
        b.holdTime = b.holdTime + 1;
        if (b.holdTime > 60) {
          b.pulling = false;
        } else {
          b.actualX = constrain(mouseX, leftLimit, rightLimit);
        }
      }

      if (!b.pulling) {
        b.actualX = b.actualX + (b.perfectX - b.actualX) * 0.08;
      }

      b.actualX = constrain(b.actualX, leftLimit, rightLimit);
    }

    drawBackWave(b);
    if (!b.hidden) {
      renderBoat(b);
    }
    drawFrontWave(b);
  }

  updateAndDrawIcebergs();

  if (finishedCount === 8 && !readingTime) {
    endingSlide = true;
  }
}

function drawEndingScreen() {
  blackAlpha = blackAlpha + 25;
  if (blackAlpha > 255) {
    blackAlpha = 255;
  }

  noStroke();
  fill(0, blackAlpha);
  rect(0, 0, width, height);

  if (blackAlpha === 255) {
    fill(255);
    textFont("monospace");
    textAlign(CENTER, CENTER);
    textSize(18);
    text(
      "Grand questions sink beneath their own weight.\nIt is the small moments that survive time.",
      width / 2,
      height / 2
    );
  }
}

function drawEverythingFrozen() {
  for (let i = 0; i < boats.length; i++) {
    let b = boats[i];
    drawBackWave(b);
    if (!b.hidden) {
      renderBoat(b);
    }
    drawFrontWave(b);
  }

  for (let i = 0; i < icebergs.length; i++) {
    let ice = icebergs[i];
    if (ice.visible) {
      drawIceberg(ice.x, ice.y, ice.scale);
    }
  }
}

function updateAndDrawIcebergs() {
  for (let i = 0; i < icebergs.length; i++) {
    let ice = icebergs[i];
    if (!ice.visible) {
      continue;
    }

    ice.x = ice.x + ice.speedX;
    let b = ice.targetBoat;

    if (!ice.hitBoat && !b.sinking && !b.sunken) {
      if (ice.x <= b.actualX + b.halfWidth * 0.65) {
        ice.hitBoat = true;
        b.sinking = true;
        b.pulling = false;
      }
    }

    drawIceberg(ice.x, ice.y, ice.scale);

    if (ice.x < -160) {
      ice.visible = false;
    }
  }
}

function drawIceberg(x, y, s) {
  push();
  translate(x, y);
  scale(s);
  translate(-200, -198);
  noStroke();

  fill("white");
  rect(107, 197, 190, 2);
  triangle(130, 198, 155, 150, 180, 198);
  triangle(155, 150, 190, 135, 177, 195);
  triangle(170, 155, 203, 100, 210, 168);
  rect(170, 155, 39, 43);
  triangle(170, 197, 205, 160, 235, 197);

  fill(135, 206, 235);
  triangle(135, 200, 200, 350, 260, 200);
  triangle(145, 200, 150, 280, 260, 200);
  triangle(220, 240, 242, 310, 260, 220);
  triangle(220, 250, 260, 200, 263, 240);

  fill(175, 230, 253);
  triangle(185, 190, 215, 150, 223, 165);
  triangle(203, 100, 209, 160, 240, 165);
  triangle(222, 150, 254, 160, 265, 195);
  triangle(233, 199, 213, 170, 265, 199);
  rect(213, 150, 18, 20);
  triangle(212, 170, 235, 155, 264, 199);
  rect(240, 179, 20, 20);
  triangle(250, 199, 250, 160, 267, 199);

  pop();
}

function openPaper(b, isDrowned) {
  b.hidden = true;
  readingTime = true;
  paperState = "TO_CENTER";
  triggeredBoat = b;
  boatIsSunken = isDrowned;

  boatOriginalX = b.actualX;
  if (isDrowned) {
    boatOriginalY = b.currentY;
  } else {
    boatOriginalY = b.laneY;
  }

  paperX = boatOriginalX;
  paperY = boatOriginalY;
  paperSize = 0.25;
  paperTime = 0;
}

function updateAndDrawPaper() {
  paperTime = paperTime + 1;
  let screenCenterX = width / 2;
  let screenCenterY = height / 2;

  if (paperState === "TO_CENTER") {
    paperX = paperX + (screenCenterX - paperX) * 0.08;
    paperY = paperY + (screenCenterY - paperY) * 0.08;
    paperSize = paperSize + (1.0 - paperSize) * 0.08;

    if (paperTime < 45) {
      drawPulseCircle(boatOriginalX, boatOriginalY, paperTime / 45);
    }

    drawA4Paper(paperX, paperY, paperSize, boatIsSunken, triggeredBoat.message);

    if (dist(paperX, paperY, screenCenterX, screenCenterY) < 2) {
      paperX = screenCenterX;
      paperY = screenCenterY;
      paperSize = 1.0;
      paperState = "READING";
    }
  } else if (paperState === "READING") {
    drawA4Paper(paperX, paperY, 1.0, boatIsSunken, triggeredBoat.message);

    noStroke();
    fill(255);
    textFont("monospace");
    textAlign(CENTER, TOP);
    textSize(11);
    text("[ PRESS SPACE TO CONTINUE ]", screenCenterX, screenCenterY + 135);
  } else if (paperState === "TO_ORIGIN") {
    paperX = paperX + (boatOriginalX - paperX) * 0.1;
    paperY = paperY + (boatOriginalY - paperY) * 0.1;
    paperSize = paperSize + (0.25 - paperSize) * 0.1;

    drawA4Paper(paperX, paperY, paperSize, boatIsSunken, triggeredBoat.message);

    if (dist(paperX, paperY, boatOriginalX, boatOriginalY) < 3) {
      paperX = boatOriginalX;
      paperY = boatOriginalY;
      paperState = "TRANSFORM_BACK";
      paperTime = 0;
      triggeredBoat.hidden = false;
    }
  } else if (paperState === "TRANSFORM_BACK") {
    let progress = 1 - paperTime / 35;
    drawPulseCircle(paperX, paperY, progress);

    if (paperTime >= 35) {
      readingTime = false;
      triggeredBoat = null;
    }
  }
}

function drawPulseCircle(x, y, progress) {
  let clamped = constrain(progress, 0, 1);
  let biggestSide = max(width, height);
  let circleSize = sin(clamped * PI) * biggestSide * 0.85;

  noFill();
  stroke(52, 132, 196, 150);
  strokeWeight(2);
  ellipse(x, y, circleSize, circleSize);
}

function drawA4Paper(x, y, s, isDrowned, message) {
  push();
  translate(x, y);
  scale(s);

  let paperWidth = 340;
  let paperHeight = 240;

  rectMode(CENTER);
  if (isDrowned) {
    fill(142, 136, 122);
    stroke(60, 56, 48);
  } else {
    fill(232, 224, 198);
    stroke(75, 70, 60);
  }
  strokeWeight(1.5);
  rect(0, 0, paperWidth, paperHeight, 2);

  if (isDrowned) {
    stroke(95, 90, 80, 130);
  } else {
    stroke(175, 166, 142, 140);
  }
  strokeWeight(1);
  line(-paperWidth / 2, -paperHeight / 2, paperWidth / 2, paperHeight / 2);
  line(paperWidth / 2, -paperHeight / 2, -paperWidth / 2, paperHeight / 2);
  line(0, -paperHeight / 2, 0, paperHeight / 2);
  line(-paperWidth / 2, 0, paperWidth / 2, 0);

  if (isDrowned) {
    noStroke();
    fill(88, 84, 74, 95);
    ellipse(-115, -75, 78, 52);
    ellipse(122, 68, 86, 58);
    ellipse(-60, 85, 55, 28);
  }

  noStroke();
  if (isDrowned) {
    fill(28, 26, 22);
  } else {
    fill(45, 42, 36);
  }
  textFont("monospace");
  textSize(12);
  textAlign(CENTER, CENTER);
  text(message, 0, 0, paperWidth - 48, paperHeight - 40);

  pop();
}

function drawTimeline() {
  let startX = 60;
  let endX = width - 60;
  let totalWidth = endX - startX;

  for (let i = 0; i <= 10; i++) {
    let baseX = startX + (totalWidth * i) / 10;
    let currentYear = 2026 + i * 100;

    let label = "....";
    if (currentYear <= 2626) {
      label = str(currentYear);
    }

    stroke(52, 132, 196, 130);
    strokeWeight(1.5);
    line(baseX, 34, baseX, height);

    noStroke();
    fill(255);
    textFont("monospace");
    textSize(11);
    textAlign(CENTER, TOP);
    text(label, baseX, 14);
  }
}

function getWaveYAt(x, b) {
  let t = waveClock + b.waveOffset + (x - b.actualX) * 0.022;
  let sinePart = sin(t) * 10;
  let noisePart = map(noise(t * 0.4), 0, 1, -6, 6);
  return b.laneY + sinePart + noisePart;
}

function drawBackWave(b) {
  let hullOffset = 22 * b.boatSize;
  noFill();
  stroke(52, 132, 196, 130);
  strokeWeight(1.5);

  beginShape();
  for (let x = 0; x <= width; x += 14) {
    vertex(x, getWaveYAt(x, b) + hullOffset);
  }
  endShape();
}

function drawFrontWave(b) {
  let hullOffset = 22 * b.boatSize;
  noStroke();
  fill(18, 52, 92, 42);

  beginShape();
  vertex(0, height);
  for (let x = 0; x <= width; x += 18) {
    vertex(x, getWaveYAt(x, b) + hullOffset + 2);
  }
  vertex(width, height);
  endShape(CLOSE);
}

function renderBoat(b) {
  let renderY = b.laneY;
  let waveAngle = 0;

  if (b.sinking || b.sunken) {
    renderY = b.currentY;
    waveAngle = 0.28 * b.sinkAmount;
  } else if (!b.finished) {
    let t = waveClock + b.waveOffset;
    let sinePart = sin(t) * 10;
    let noisePart = map(noise(t * 0.4), 0, 1, -6, 6);
    renderY = b.laneY + sinePart + noisePart;
    waveAngle = cos(t) * 0.12;
  }

  push();
  translate(b.actualX, renderY);
  rotate(waveAngle);
  scale(b.boatSize);
  translate(-centerX, -centerY);
  drawBoat(b.isBig, b.sinkAmount);
  pop();
}

function drawBoat(isBig, sinkAmount) {
  let r = 232;
  let g = 224;
  let b = 198;

  if (isBig) {
    r = 245;
    g = 232;
    b = 185;
  }

  r = r + (95 - r) * sinkAmount;
  g = g + (92 - g) * sinkAmount;
  b = b + (84 - b) * sinkAmount;

  fill(r, g, b);
  stroke(75, 70, 60);
  strokeWeight(1.5);

  for (let i = 0; i < boat.length; i++) {
    let t = boat[i];
    triangle(t[0], t[1], t[2], t[3], t[4], t[5]);
  }

  strokeWeight(1.1);
  line(200, 150, 202, 215);
  line(200, 150, 198, 215);
}

function keyPressed() {
  if (key === " " && readingTime && paperState === "READING") {
    paperState = "TO_ORIGIN";
    return false;
  }
}

function mousePressed() {
  if (readingTime || endingSlide) {
    return;
  }

  for (let i = 0; i < boats.length; i++) {
    let b = boats[i];
    let canGrab = !b.finished && !b.sinking && !b.sunken;
    let mouseIsClose = dist(mouseX, mouseY, b.actualX, b.laneY) < b.halfWidth;

    if (canGrab && mouseIsClose) {
      b.pulling = true;
      b.holdTime = 0;
      break;
    }
  }
}

function mouseReleased() {
  for (let i = 0; i < boats.length; i++) {
    boats[i].pulling = false;
    boats[i].holdTime = 0;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  let spacing = height / 9;

  for (let i = 0; i < boats.length; i++) {
    boats[i].laneY = spacing * (i + 1);
    if (!boats[i].sinking && !boats[i].sunken) {
      boats[i].currentY = boats[i].laneY;
    }
  }
}
