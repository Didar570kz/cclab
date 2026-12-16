/*
  Check our the GOAL and the RULES of this exercise at the bottom of this file.
  
  After that, follow these steps before you start coding:

1. rename the dancer class to reflect your name (line 35).
2. adjust line 20 to reflect your dancer's name, too.
3. run the code and see if a square (your dancer) appears on the canvas.
4. start coding your dancer inside the class that has been prepared for you.
5. have fun.
*/

let dancer;

function setup() {
  // no adjustments in the setup function needed...
  createCanvas(windowWidth, windowHeight);

  // ...except to adjust the dancer's name on the next line:
  dancer = new Didar(width / 2, height / 2);
}

function draw() {
  // you don't need to make any adjustments inside the draw loop
  background(0);
  drawFloor(); // for reference only

  dancer.update();
  dancer.display();
}

// You only code inside this class.
// Start by giving the dancer your name, e.g. LeonDancer.
class Didar {
  constructor(startX, startY) {
    this.x = startX;
    this.y = startY;
    // add properties for your dancer here:
    //..
    //..
    //..
    this.bodyAngle = 0;
    this.bodyBounce = 0;
    this.handAngle = 0;
    this.handBounce = 0;
  }
  update() {
    // update properties here to achieve
    // your dancer's desired moves and behaviour
    this.bodyAngle += 0.08;
    this.bodyBounce = sin(this.bodyAngle) * 8;

    this.handAngle += TWO_PI / 60;
    this.handBounce = sin(this.handAngle) * 20;
  }
  display() {
    // the push and pop, along with the translate 
    // places your whole dancer object at this.x and this.y.
    // you may change its position on line 19 to see the effect.
    push();
    translate(this.x, this.y);
    translate(0, this.bodyBounce);
    scale(0.42);
    translate(-200, -100);

    // ******** //
    // ⬇️ draw your dancer from here ⬇️

//spain red kit
  //red base
  fill('red')
  rect(155,180,90,140)
  //blue hands left
  fill(2, 56, 107)
  rect(120,180,40,40)
  //blue hands right
  fill(17, 56, 107)
  rect(240,180,40,40)

  //yellow small things
  //yellow line centre
  fill(255, 238, 110)
  rect(200,180,2,140)
  //yellow line left
  fill(255, 238, 110)
  rect(180,180,2,140)
  //yellow line right
  fill(255, 238, 110)
  rect(220,180,2,140)
  //yellow line left 2
  fill(255, 238, 110)
  rect(165,180,2,140)
  //yellow line right 2
  fill(255, 238, 110)
  rect(235,180,2,140)

  //yellow logos
  fill(255, 238, 110)
  triangle(168,222,177,202,185,222)
  fill(255, 238, 110)
  rect(215,205,15,20)


  
  //JEANS
  fill(177, 213, 227)
  rect(155,315,90,140)
  fill(77, 91, 97)
  rect(200,370,2,140)
  
//BODY

   //HEAD
      
//neck
      fill(255, 198, 176)
      rect(180,162,40,20)
  
      //FACE
      fill(255, 198, 176)
      circle(200,135,80)

      fill('white')
      circle(182,128,13)
      fill('white')
      circle(218,128,13)

      fill('black')
      circle(182,128,4)
      fill('black')
      circle(218,128,4)

    //smile
     fill('white')
  arc(200, 150, 20, 20, 0, PI + QUARTER_PI, PIE, 5)

  
  //hands
    //left hand
  fill(255, 198, 176)
  rect(249,220,28,90)
  //right hand
  push();
  translate(0, -110 + this.handBounce);
  fill(255, 198, 176)
  rect(123,220,28,90)
  pop();

  fill('black')
      rect(175,125,20,10)
      fill('black')
      rect(205,125,20,10)
      fill('black')
      rect(161,122,80,2)
      fill(242, 133, 44)
      rect(175,121,50,4)




    // ⬆️ draw your dancer above ⬆️
    // ******** //

    // the next function draws a SQUARE and CROSS
    // to indicate the approximate size and the center point
    // of your dancer.
    // it is using "this" because this function, too, 
    // is a part if your Dancer object.
    // comment it out or delete it eventually.
pop();
  }
}
  

/*
GOAL:
The goal is for you to write a class that produces a dancing being/creature/object/thing. In the next class, your dancer along with your peers' dancers will all dance in the same sketch that your instructor will put together. 

RULES:
For this to work you need to follow one rule: 
- Only put relevant code into your dancer class; your dancer cannot depend on code outside of itself (like global variables or functions defined outside)
- Your dancer must perform by means of the two essential methods: update and display. Don't add more methods that require to be called from outside (e.g. in the draw loop).
- Your dancer will always be initialized receiving two arguments: 
  - startX (currently the horizontal center of the canvas)
  - startY (currently the vertical center of the canvas)
  beside these, please don't add more parameters into the constructor function 
- lastly, to make sure our dancers will harmonize once on the same canvas, please don't make your dancer bigger than 200x200 pixels. 
*/