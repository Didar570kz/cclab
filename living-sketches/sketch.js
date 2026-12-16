// original images
let scannedImages = [];

// current indices for animation
let currentIndex = 0;

async function setup() {
  createCanvas(800, 500);

  // load all images first
  const imagePromises = [];
  for (let i = 0; i < 8; i++) {
    imagePromises.push(loadImage("assets/image" + i + ".jpg"));
  }
  scannedImages = await Promise.all(imagePromises);

  // erase background and crop images
  // how to use: eraseBackground(imageArray, threshold);
  eraseBackground(scannedImages, 300);
}

function draw() {
  background(255);

  currentIndex = floor((frameCount / 15) % scannedImages.length);

  push();
  translate(width / 2, height / 2);
  imageMode(CENTER);
  image(
    scannedImages[currentIndex],
    0,
    0,
    scannedImages[currentIndex].width * 0.12,
    scannedImages[currentIndex].height * 0.12
  );
  pop();
}

// IMAGE PROCESSING FUNCTIONS
// You shouldn't need to modify these helper functions:
function crop(images, x, y, width, height) {
  const croppedImages = [];
  for (let imageIndex = 0; imageIndex < images.length; imageIndex++) {
    croppedImages.push(images[imageIndex].get(x, y, width, height));
  }
  return croppedImages;
}

function eraseBackground(images, threshold = 10) {
  for (let imageIndex = 0; imageIndex < images.length; imageIndex++) {
    const currentImage = images[imageIndex];
    currentImage.loadPixels();
    for (
      let pixelIndex = 0;
      pixelIndex < currentImage.pixels.length;
      pixelIndex += 4
    ) {
      let distanceFromWhite = 255 - currentImage.pixels[pixelIndex];
      distanceFromWhite += 255 - currentImage.pixels[pixelIndex + 1];
      distanceFromWhite += 255 - currentImage.pixels[pixelIndex + 2];
      if (distanceFromWhite < threshold) {
        currentImage.pixels[pixelIndex + 3] = 0;
      }
    }
    currentImage.updatePixels();
  }
  // this function uses the pixels array
  // we will cover this later in the semester - stay tuned :D
}