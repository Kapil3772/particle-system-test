class Rect {
  constructor(x, y, w, h) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
  }
  top() {
    return this.y;
  }
  bottom() {
    return this.y + this.h;
  }
  right() {
    return this.x + this.w;
  }
  left() {
    return this.x;
  }
  centerX() {
    return this.x + this.w / 2.0;
  }
  centerY() {
    return this.y + this.h / 2.0;
  }
}
class PhysicsRect extends Rect {
  constructor(x, y, w, h) {
    super(x, y, w, h);
    this.prevX = x;
    this.prevY = y;
    this.gridX = 0;
    this.gridY = 0;
  }
  intersects(rect) {
    return (
      this.right() > rect.left() &&
      this.bottom() > rect.top() &&
      this.left() < rect.right() &&
      this.top() < rect.bottom()
    );
  }
  intersectsPoint(x, y) {
    return (
      this.right() > x && this.left() < x && y > this.top() && y < this.bottom()
    );
  }
}
class AudioManager {
  constructor() {
    this.sounds = new Map();
    this.currentBgms = new Set();
  }

  load(name, path, volume = 1) {
    return new Promise((resolve, reject) => {
      const sound = new Audio();

      sound.preload = "auto";
      sound.volume = volume;

      sound.addEventListener(
        "canplaythrough",
        () => {
          this.sounds.set(name, sound);
          resolve(sound);
        },
        { once: true },
      );

      sound.addEventListener(
        "error",
        () => reject(new Error(`Failed to load ${path}`)),
        { once: true },
      );

      sound.src = path;
      sound.load();
    });
  }

  play(name) {
    const sound = this.sounds.get(name);
    if (!sound) return;

    const clone = sound.cloneNode();
    clone.volume = sound.volume;
    clone.play();

    clone.onended = () => clone.remove();
  }

  playBgm(name, loop = true) {
    const music = this.sounds.get(name);
    if (!music) return;

    // Already playing?
    if (this.currentBgms.has(music) && !music.paused) return;

    music.loop = loop;
    music.currentTime = 0;
    music.play();

    this.currentBgms.add(music);
  }

  stopBgm(name) {
    const music = this.sounds.get(name);
    if (!music) return;

    music.pause();
    music.currentTime = 0;

    this.currentBgms.delete(music);
  }

  stopAllBgm() {
    for (const music of this.currentBgms) {
      music.pause();
      music.currentTime = 0;
    }

    this.currentBgms.clear();
  }

  pauseAllBgm() {
    for (const music of this.currentBgms) {
      music.pause();
    }
  }

  resumeAllBgm() {
    for (const music of this.currentBgms) {
      music.play();
    }
  }

  setVolume(name, volume) {
    const sound = this.sounds.get(name);
    if (!sound) return;

    sound.volume = volume;
  }
}
class GameButton extends Rect {
  constructor(game, x, y, w, h, text) {
    super(x, y, w, h);
    this.game = game;
    this.text = text;
    this.bgColor = "#369E56";
    this.hoverColor = "#46C26A";
    this.textColor = "white";
    this.borderColor = "white";
    this.hovered = false;
  }
  containsPoint(x, y) {
    return (
      x >= this.x && x <= this.x + this.w && y >= this.y && y <= this.y + this.h
    );
  }
  update() {
    this.hovered = this.containsPoint(
      this.game.globalInputs.mouseX,
      this.game.globalInputs.mouseY,
    );
  }
  isClicked() {
    return this.game.globalInputs.attackPressed && this.hovered;
  }
  render(ctx) {
    ctx.fillStyle = this.hovered ? this.hoverColor : this.bgColor;
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.borderColor;
    ctx.strokeRect(this.x, this.y, this.w, this.h);
    ctx.fillStyle = this.textColor;
    ctx.font = "bold 28px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.text, this.x + this.w / 2, this.y + this.h / 2);
  }
}
class ProgressBar extends Rect {
  constructor(entity, x, y, w, h, baseProgress = 0) {
    super(x, y, w, h);
    this.entity = entity;
    this.baseProgress = baseProgress;
    this.currentProgress = this.baseProgress;
    this.progressColor = "green";
    this.maxProgress = 1;
    this.increasedProgress = this.baseProgress;
    this.progressVelocity = this.maxProgress; // x width completes per sec
    this.isDone = false;
    this.progressInfo = null;
  }
  update(dt) {
    this.currentProgress += this.progressVelocity * dt;
    this.currentProgress = Math.min(
      this.currentProgress,
      this.increasedProgress,
    );
    if (this.currentProgress == this.maxProgress && !this.isDone) {
      this.isDone = true;
    }
  }
  render(ctx) {
    ctx.fillStyle = this.progressColor;
    const fillW = (this.w / this.maxProgress) * this.currentProgress;
    ctx.fillRect(this.x, this.y, fillW, this.h);
    ctx.strokeStyle = "black";
    ctx.strokeRect(this.x, this.y, this.w, this.h);
    // info render
    if (this.progressInfo != null) {
      ctx.fillStyle = "white";
      ctx.font = "20 px bold";
      ctx.fillText(this.progressInfo, this.x, this.y - 10);
    }
  }
  incrementProgress(progress) {
    this.increasedProgress = Math.min(progress, this.maxProgress);
  }
  changeProgressInfo(info) {
    this.progressInfo = info;
  }
}
class GameInputs {
  constructor() {
    this.leftPressed = false;
    this.rightPressed = false;
    this.jumpPressed = false;
    this.jumpHandeled = false;
    this.enterPressed = false;
    this.shiftPressed = false;
    this.attackPressed = false;
    this.aimPressed = false;
    this.holdUpdate = false;
    this.mouseX = 0;
    this.mouseY = 0;
  }
  reset() {
    this.leftPressed = false;
    this.rightPressed = false;
    this.jumpPressed = false;
    this.jumpHandeled = false;
    this.enterPressed = false;
    this.shiftPressed = false;
    this.attackPressed = false;
    this.aimPressed = false;
    this.holdUpdate = false;
  }
}


//Non collidabe particles
class OrbParticle extends PhysicsRect {
  constructor(x, y, w, h, targetEntity) {
    super(x, y, w, h);
    this.onAir = true;
    this.targetEntity = targetEntity;
    this.gravity = this.targetEntity.game.gravity;
  }
}

class LifeStealParticle extends OrbParticle {
  constructor(sourceHealth, x, y, w, h, targetEntity) {
    super(x, y, w, h, targetEntity);
    this.sourceHealth = sourceHealth;
    this.detectRect = new Rect(0, 0, 100, 100);
    this.detectRect.x = this.x - this.detectRect.w / 2;
    this.detectRect.y = this.y - this.detectRect.h / 2;

    this.game = this.targetEntity.game;

    this.camera = this.game.camera;

    // Initial burst
    this.xVelocity = (Math.random() - 0.5) * 300;
    this.yVelocity = (Math.random() - 0.5) * 250;
    this.frictionalFactor = 1;
    this.isFollowing = false;

    this.lifeTimer = 8;

    this.size = 1 + Math.random() * 3;
    this.w = this.size;
    this.h = this.size;
    this.heal = this.sourceHealth * 0.07 + this.size;
    this.healApplied = false;

    this.isDead = false;
  }

  update(dt) {
    this.prevX = this.x;
    this.prevY = this.y;
    // Movement
    this.xVelocity *= this.frictionalFactor;
    this.x += this.xVelocity * dt;
    this.y += this.yVelocity * dt;

    if (this.yVelocity == 0) {
      this.onAir = false;
      this.frictionalFactor = 0.99;
    } else {
      this.frictionalFactor = 1;
    }

    this.lifeTimer = Math.max(this.lifeTimer - dt, 0);

    if (this.onAir && this.lifeTimer <= 0) {
      this.isDead = true;
    }
    // Gravity only before homing
    if (!this.isFollowing) {
      this.yVelocity += this.gravity * dt;
    }

    // Update detect rect
    this.detectRect.x = this.x - this.detectRect.w / 2;
    this.detectRect.y = this.y - this.detectRect.h / 2;

    // Begin following
    if (!this.isFollowing && this.targetEntity.intersects(this.detectRect)) {
      this.isFollowing = true;
    }

    if (this.isFollowing) {
      const dx = this.targetEntity.centerX() - this.centerX();
      const dy = this.targetEntity.centerY() - this.centerY();

      const dist = Math.hypot(dx, dy);

      if (dist > 1) {
        const accel = 1800;

        this.xVelocity += (dx / dist) * accel * dt;
        this.yVelocity += (dy / dist) * accel * dt;

        // Damping for smooth movement
        this.xVelocity *= 0.98;
        this.yVelocity *= 0.98;
      }

      // Collected
      if (dist < 10) {
        this.isDead = true;
      }
    }
  }

  render(ctx) {
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(
      this.centerX() + this.camera.camOffsetX,
      this.centerY() + this.camera.camOffsetY,
      this.w / 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.closePath();
    ctx.strokeStyle = "red";
    ctx.strokeRect(
      this.x + this.camera.camOffsetX,
      this.y + this.camera.camOffsetY,
      this.w,
      this.h,
    );
  }
}

class BloodParticle {
  constructor(x, y, camera) {
    this.x = x;
    this.y = y;
    this.camera = camera;

    this.vx = (Math.random() - 0.5) * 300;
    this.vy = (Math.random() - 0.5) * 200;

    this.lifeTimer = 8;
    this.size = 1 + Math.random() * 3;
    this.w = this.size;
    this.h = this.size;
    this.dead = false;

    this.onGround = false;
    this.onGroundLifeTimer = 7;
    this.decayTransitionAlpha = 1;
    this.decayAlphaVelocity = 0.33; //1 unit per sec
    this.decayTransitionStarted = false;
  }

  update(dt) {
    this.lifeTimer -= dt;
    if (this.lifeTimer <= 0 && !this.onGround) {
      this.dead = true;
    }

    if (this.onGround) {
      this.onGroundLifeTimer -= dt;
      if (this.onGroundLifeTimer <= 0) {
        this.decayTransitionStarted = true;
      }
    } else {
      this.vy += 500 * dt; // gravity

      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }
    if (this.decayTransitionStarted) {
      this.decayTransitionAlpha = Math.max(
        this.decayTransitionAlpha - this.decayAlphaVelocity * dt,
        0,
      );
      if (this.decayTransitionAlpha <= 0) {
        this.dead = true;
      }
    }
  }

  render(ctx) {
    ctx.fillStyle = "rgba(160, 0, 0," + this.decayTransitionAlpha + ")";
    //ctx.fillStyle = "white";
    ctx.fillRect(
      this.x + this.camera.camOffsetX,
      this.y + this.camera.camOffsetY,
      this.w,
      this.h,
    );
  }
}

class SparkParticle {
  constructor(x, y, w, h, angle, camera) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.angle = angle;
    this.camera = camera;
    
    const colors = [
      "#ffffff",
      "#fff59d",
      "#ff9800",
      "#80d8ff"
    ];
    this.color = colors[Math.floor(Math.random() * colors.length)];
    
    this.speed = 500 + Math.random() * 20;
    
    // Initialize velocity immediately
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    
    this.length = this.speed * 0.3;
    
    this.alpha = 1;
    this.isDead = false;
  }
  
  update(dt) {
    // Wobble
    this.angle += (Math.random() - 0.5) * 0.08;
    
    // Slow down (frame-rate independent)
    this.speed *= Math.pow(0.9, dt * 60);
    
    // Recalculate velocity
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    
    // Move
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    
    // Stretch based on speed
    this.w = this.speed * 0.1;
    
    // Shrink
    this.w *= Math.pow(0.9, dt * 60);
    this.h *= Math.pow(0.9, dt * 60);
    
    // Fade
    this.alpha *= Math.pow(0.92, dt * 60);
    
    if (this.w < 1 || this.alpha < 0.02) {
      this.isDead = true;
    }
  }
  
  render(ctx) {
    const drawX = this.x + this.camera.camOffsetX;
    const drawY = this.y + this.camera.camOffsetY;
    
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    
    ctx.translate(drawX, drawY);
    ctx.rotate(this.angle);
    
    ctx.beginPath();
    ctx.moveTo(-this.w / 2, 0);
    ctx.lineTo(0, -this.h / 2);
    ctx.lineTo(this.w / 2, 0);
    ctx.lineTo(0, this.h / 2);
    ctx.closePath();
    
    ctx.fill();
    
    ctx.restore();
  }
}

class ShockwaveParticle {
  constructor(x, y, radius, camera) {
    this.x = x;
    this.y = y;
    
    this.radius = radius;
    this.camera = camera;
    
    this.lineWidth = 3;
    this.alpha = 1;
    
    this.expandSpeed = 90; // pixels/sec
    this.fadeSpeed = 0.5; // alpha/sec
    
    this.isDead = false;
  }
  
  update(dt) {
    this.radius += this.expandSpeed * dt;
    
    this.alpha -= this.fadeSpeed * dt;
    this.alpha = Math.max(this.alpha, 0);
    
    this.lineWidth *= Math.pow(0.96, dt * 60);
    
    if (this.alpha <= 0 || this.lineWidth < 0.1
    ) {
      this.isDead = true;
    }
  }
  
  render(ctx) {
    const drawX = this.x + this.camera.camOffsetX;
    const drawY = this.y + this.camera.camOffsetY;
    
    ctx.save();
    
    ctx.globalAlpha = this.alpha;
    ctx.strokeStyle = "white";
    ctx.lineWidth = this.lineWidth;
    
    ctx.beginPath();
    ctx.arc(drawX, drawY, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.restore();
  }
}

class AshParticle extends Rect {
  constructor(x, y, w, h, ascendSpeed, camera) {
    super(x, y, w, h);
    
    this.camera = camera;
    
    // Upward velocity
    this.vy = -(ascendSpeed * (0.5 + Math.random() * 0.5));
    
    // Random horizontal movement
    this.vx = (Math.random() - 0.5) * 20;
    
    // Wind
    this.wind = (Math.random() - 0.5) * 40;
    this.windTimer = 0;
    
    this.alpha = 1;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 4;
    
    this.isDead = false;
  }
  
  update(dt) {
    // Every 0.2–0.6s choose a new wind direction
    this.windTimer -= dt;
    if (this.windTimer <= 0) {
      this.wind = (Math.random() - 0.5) * 60;
      this.windTimer = 0.2 + Math.random() * 0.4;
    }
    
    // Wind smoothly affects velocity
    this.vx += (this.wind - this.vx) * 2 * dt;
    
    // Slightly slow upward movement
    this.vy *= Math.pow(0.998, dt * 60);
    
    // Move
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    
    // Rotate
    this.rotation += this.rotationSpeed * dt;
    
    // Fade
    this.alpha -= 0.1 * dt;
    
    if (this.alpha <= 0) {
      this.isDead = true;
    }
  }
  
  render(ctx) {
    const drawX = this.x + this.camera.camOffsetX;
    const drawY = this.y + this.camera.camOffsetY;
    
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(drawX + this.w / 2, drawY + this.h / 2);
    ctx.rotate(this.rotation);
    
    ctx.fillStyle = "#ff9c5c";
    ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
    
    ctx.restore();
  }
}



// Collidable particles
class RainDrops extends PhysicsRect{
  constructor(game,x,y,w,h,angle,speed){
    super(x,y,w,h);
    this.game = game;
    this.camera = this.game.camera;
    this.angle = angle;
    this.zIndex = Math.max(Math.random() * 3,1) // Assuming 0.1 index = 1 z index
    this.speed = 1/this.zIndex * speed*1.2;
    //this.speed = 80 + Math.random() * 250;
    this.w *= 1/this.zIndex;
    this.h *= 1/this.zIndex;
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    
    this.isDead = false;
    this.lifeTimer = 15;
  }
  update(dt){
    this.lifeTimer-=dt;
    if(this.lifeTimer<=0){
      this.isDead = true;
    }
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    
    this.x+=this.vx*dt;
    this.y += this.vy*dt;
    
    //Collision handel
    const rect = this.game.solidRect;
    if(this.intersects(rect)){
      if (this.zIndex > 1.1 && this.zIndex < 2) {
      const count = 2 + Math.floor(Math.random() * 5);
      for (let i = 0; i < count; i++) {
        const splashAngle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI;
        this.game.particleManager.sparkParticles.push(
          new RainDroplet(this.centerX(), rect.top(), Math.random()*1 + 0.5, Math.random()*1 + 0.5,splashAngle ,this.camera));
      }
      
    }
    this.isDead = true;
    }
  }
  render(ctx){
    const drawX = this.x + this.camera.camOffsetX;
    const drawY = this.y + this.camera.camOffsetY;
    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.rotate(this.angle);
    ctx.fillStyle="grey";
    ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
    ctx.restore();
  }
}
class RainDroplet extends Rect {
  constructor(x,y,w,h,angle,camera){
    super(x,y,w,h);
    this.camera = camera;
    this.speed =100 + Math.random()*200;
    this.angle = angle;
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    //this.gravity = 900;
    this.gravity = 800 + Math.random() * 400;
    
    //fading droplets
    this.alpha = 1;
    this.alphaDecayVelocity = 1.7; // alpha per sec
    this.isDead = false;
  }
  update(dt){
    this.vy += this.gravity*dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    
    this.w *= Math.pow(0.9, dt * 0.5);
    this.h *= Math.pow(0.9, dt * 0.5);
    this.alpha -= this.alphaDecayVelocity*dt;
    if(this.w<0.1 || this.alpha<0.1){
      this.isDead = true;
    }
  }
  render(ctx){
    const drawX = this.x + this.camera.camOffsetX;
    const drawY = this.y + this.camera.camOffsetY;
    ctx.fillStyle = "rgba(255,255,255,"+this.alpha+")";
    ctx.fillRect(drawX, drawY, this.w, this.h);
  }
}



class TileCollisionHandeler {
  constructor(entity, tileW, tileH) {
    this.entity = entity;
    this.tileW = tileW;
    this.tileH = tileH;
    this.physicsRectAround = [];
  }
  resolveHorizontalCollision() {
    for (const tile of this.physicsRectAround) {
      if (tile.intersects(this.entity)) {
        //horisontal resolve
        if (this.entity.prevX + this.entity.w <= tile.left()) {
          // Came from left
          this.entity.x = tile.left() - this.entity.w;
        } else if (this.entity.prevX >= tile.right()) {
          // Came from right
          this.entity.x = tile.right();
        }
      }
    }
  }
  resolveVerticalCollision() {
    for (const tile of this.physicsRectAround) {
      if (tile.intersects(this.entity)) {
        //vertical resolve
        if (this.entity.yVelocity > 0) {
          this.entity.y = tile.top() - this.entity.h;
          this.entity.yVelocity = 0;
        } else if (this.entity.yVelocity < 0) {
          this.entity.y = tile.bottom();
          this.entity.yVelocity = 0;
        }
      }
    }
  }
  updatePhysicsTilesAround() {
    this.physicsRectAround = [];
    let gridLeft = Math.floor(this.entity.left() / this.tileW);
    let gridRight = Math.ceil(this.entity.right() / this.tileW);
    let gridTop = Math.floor(this.entity.top() / this.tileH);
    let gridBottom = Math.ceil(this.entity.bottom() / this.tileH);
    for (let i = gridLeft; i <= gridRight; i++) {
      for (let j = gridTop; j <= gridBottom; j++) {
        const tile = this.entity.game.currentMode.tileMap.onGridTiles.get(
          `${i},${j}`,
        );
        if (tile != null) {
          this.physicsRectAround.push(tile);
        }
      }
    }
  }
}

class Player extends PhysicsRect {
  constructor(game, x, y, w, h) {
    super(x, y, w, h);
    this.game = game;
    this.init();
  }
  init() {
    this.initialX = this.x;
    this.initialY = this.y;
    this.direction = null;
    this.xVelocity = 50; //px per second
    this.yVelocity = 0; //px per second
    this.gravity = 20;
    this.maxFallVelocity = 900; //px per sec
    
    this.camera = this.game.camera;

    //physics ddependencies
    this.tileCollisionHandeler = new TileCollisionHandeler(this, 32, 32);

  }
  update(dt) {
    this.prevX = this.x;
    this.prevY = this.y;

    this.direction = 0;

    this.x = this.x + (this.xVelocity * dt *this.direction);

    this.prevX = this.x;
    this.prevY = this.y;
  }
  render(ctx) {
    const drawX = this.x + this.camera.camOffsetX;
    const drawY = this.y + this.camera.camOffsetY;
    ctx.strokeStyle = "white";
    ctx.strokeRect(drawX,drawY,this.w,this.h);
    
  }
}

class Camera extends Rect {
  constructor(x, y, w, h, game, relativeEntity) {
    super(x, y, w, h);
    this.game = game;
    this.entity = relativeEntity; // entity where thr camera focuses
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.xSmoothnessFactor = 4;
    this.ySmoothnessFactor = 4;
  }
  update(dt) {
    this.x += (this.entity.centerX() - this.x) * dt * this.xSmoothnessFactor;
    this.y +=
      (this.entity.centerY() - this.y) * dt * this.ySmoothnessFactor;
    this.camOffsetX = this.game.vCanvasW / 2 - this.x;
    this.camOffsetY = this.game.vCanvasH / 2 - this.y;
  }
  render(ctx) {
    return;
    ctx.fillStyle = "green";
    ctx.fillRect(this.x - this.w/2 + this.camOffsetX, this.y - this.h/2+this.camOffsetY,this.w,this.h);
  }
}

class ParticleManager {
  constructor(game) {
    this.game = game;
    this.bloodParticles = [];
    this.lifeStealParticles = [];
    this.sparkParticles = [];
    this.smokeParticles = [];
    this.rainSpawnerTime = 0.2;
    this.rainSpawnerTimer = this.rainSpawnerTime;
    this.ashSpawnerTimer = this.rainSpawnerTime;
  }
  update(dt) {
    //this.updateRain(dt);
    this.updateAsh(dt);
    for (const particle of this.bloodParticles) {
      particle.update(dt);
    }
    for (const particle of this.lifeStealParticles) {
      particle.update(dt);
    }
    for(const particle of this.sparkParticles){
      particle.update(dt);
    }
    this.filterDeadParticles();
  }
  render(ctx) {
    ctx.strokeStyle = "red";
    const rect = this.game.solidRect;
    ctx.strokeRect(rect.x + this.game.camera.camOffsetX,rect.y + this.game.camera.camOffsetY,rect.w,rect.h);
    for (const particle of this.bloodParticles) {
      particle.render(ctx);
    }
    for (const particle of this.lifeStealParticles) {
      particle.render(ctx);
    }
    for (const particle of this.sparkParticles) {
      particle.render(ctx);
    }
  }
  addBloodParticle(x, y) {
    this.bloodParticles.push(
      new BloodParticle(x, y, this.game.camera),
    );
  }
  addLifeStealParticle(x, y){
    console.log("adding")
    this.lifeStealParticles.push(
      new LifeStealParticle(0,x,y,2,2,this.game.player)
    );
  }
  filterDeadParticles() {
    for (let i = this.bloodParticles.length - 1; i >= 0; i--) {
      const bloodParticle = this.bloodParticles[i];
      
      if (bloodParticle.isDead) {
        this.bloodParticles.splice(i, 1);
      }
    }
    for (let i = this.lifeStealParticles.length - 1; i >= 0; i--) {
      const lifeStealParticle = this.lifeStealParticles[i];
      
      if (lifeStealParticle.isDead) {
        this.lifeStealParticles.splice(i, 1);
      }
    }
    for (let i = this.sparkParticles.length - 1; i >= 0; i--) {
      const sparkParticle = this.sparkParticles[i];
  
      if (sparkParticle.isDead) {
        this.sparkParticles.splice(i, 1);
      }
    }
  }
  updateRain(dt){
    this.rainSpawnerTimer -= dt;
    if (this.rainSpawnerTimer <= 0) {
      this.rainSpawnerTimer = this.rainSpawnerTime;
      for (let i = 0; i < 60; i++) {
        this.sparkParticles.push(new RainDrops(this.game, Math.random() * (this.game.vCanvasW + 300) - 400, -200, 8, 2, Math.PI / 4 + (Math.random() * Math.PI / 16), 400));
      }
    }
  }
  updateAsh(dt){
    this.ashSpawnerTimer -= dt;
    if (this.ashSpawnerTimer <= 0) {
    this.ashSpawnerTimer = this.rainSpawnerTime;
    const rect = this.game.solidRect;
    for (let i = 0; i < 5; i++) {
      this.sparkParticles.push(new AshParticle(rect.left() + Math.random()*rect.w,rect.top(),1,1,100,this.game.camera));
    }
  }
  }
}

class Game {
  constructor() {
    this.canvas = document.getElementById("game");
    this.canvas.width = this.canvasW;
    this.canvas.height = this.canvasH;
    this.resize();
    this.canvasW = this.canvas.width;
    this.canvasH = this.canvas.height;
    this.ctx = this.canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;

    this.vCanvas = document.createElement("canvas");
    this.vCanvasW = this.canvasW / 2;
    this.vCanvasH = this.canvasH / 2;
    this.vCanvas.width = this.vCanvasW;
    this.vCanvas.height = this.vCanvasH;
    this.vCtx = this.vCanvas.getContext("2d");
    this.vCtx.imageSmoothingEnabled = false;
    this.assetLoaded = false;
    this.init();
  }
  resize() {
  this.canvas.width = window.innerWidth;
  this.canvas.height = Math.min(window.innerHeight - 10,10000);
}

  init() {
    this.gravity = 500;
    //global effects
    this.screenShakeStrength = 0;
    this.screenShakeDecayVelocity = 70;
    this.shakeX = 0;
    this.shakeY = 0;
    //game inputs
    this.gameRenderingRect = new Rect(
      -50,
      -50,
      this.vCanvasW + 100,
      this.vCanvasH + 100,
    );
    this.globalInputs = new GameInputs();
    this.bindInputs();
    
    //main loop dependenciesa
    this.nowMs = performance.now();
    this.prevMs = this.nowMs;
    this.deltaTime = 0;

    this.playerW = 16;
    this.playerH = 42;
    this.camera = new Camera(0,0,10,10,this,null);
    this.player = new Player(this,0,0,this.playerW,this.playerH);
    this.camera.entity = this.player;
    this.solidRect = new PhysicsRect(-this.vCanvasW/2,this.vCanvasH/3,this.vCanvasW *2,500);
    
    //managers
    this.particleManager = new ParticleManager(this);
    
    this.assetLoaded = true;
    this.gameloop();
  }
  
  bindInputs() {
  this.canvas.addEventListener("touchstart", (e) => {
    const rect = this.canvas.getBoundingClientRect();
    
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      
      // Screen -> canvas
      const canvasX = touch.clientX - rect.left;
      const canvasY = touch.clientY - rect.top;
      
      // Canvas -> virtual canvas
      const gameX = canvasX * (this.vCanvasW / this.canvas.width);
      const gameY = canvasY * (this.vCanvasH / this.canvas.height);
      
      // Virtual canvas -> world coordinates
      const worldX = gameX - this.camera.camOffsetX;
      const worldY = gameY - this.camera.camOffsetY;
      
      this.particleManager.addBloodParticle(worldX, worldY);
      for(let i=0;i<50;i++){
      this.particleManager.sparkParticles.push(new SparkParticle(worldX,worldY,20,3,Math.random()*Math.PI*2,this.camera));
      }
      this.particleManager.sparkParticles.push(new ShockwaveParticle(worldX,worldY,2,this.camera));
      this.applyScreenShake(10);
      this.particleManager.sparkParticles.push(new AshParticle(worldX,worldY,2,2,100,this.camera));
    }
  });
  
  this.canvas.addEventListener("touchmove", (e) => {
    const rect = this.canvas.getBoundingClientRect();
    
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      
      const canvasX = touch.clientX - rect.left;
      const canvasY = touch.clientY - rect.top;
      
      const gameX = canvasX * (this.vCanvasW / this.canvas.width);
      const gameY = canvasY * (this.vCanvasH / this.canvas.height);
      
      const worldX = gameX - this.camera.camOffsetX;
      const worldY = gameY - this.camera.camOffsetY;
      
      this.particleManager.addBloodParticle(worldX, worldY);
      this.particleManager.addLifeStealParticle(worldX,worldY);
      for (let i = 0; i < 50; i++) {
  this.particleManager.sparkParticles.push(new SparkParticle(worldX, worldY, 20, 3, Math.random() * Math.PI * 2, this.camera));
}
    }
  });
}
  
  gameloop() {
    //delta time calculation
    this.nowMs = performance.now();
    this.deltaTime = (this.nowMs - this.prevMs) / 1000;
    this.deltaTime = Math.min(this.deltaTime, 0.05);
    this.prevMs = this.nowMs;
    
    this.update(this.deltaTime);
    this.render(this.vCtx);

    requestAnimationFrame(() => this.gameloop());
  }
  
  update(dt) {
    this.updateScreenShake(dt);
    this.player.update(dt);
    this.camera.update(dt);
    this.particleManager.update(dt);
  }
  
  updateScreenShake(dt) {
    this.screenShakeStrength = Math.max(
      this.screenShakeStrength - this.screenShakeDecayVelocity * dt,
      0,
    );
    let angle = Math.random() * Math.PI * 2;
    this.shakeX = this.screenShakeStrength * Math.cos(angle);
    this.shakeY = this.screenShakeStrength * Math.sin(angle);
  }
  
  render(ctx) {
    ctx.clearRect(0, 0, this.vCanvasW, this.vCanvasH);
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, this.vCanvasW, this.vCanvasH);

    this.renderGame(ctx);
    
    //rendering vCtx into ctx
    this.ctx.clearRect(0, 0, 250, 250);
    this.ctx.fillStyle = "grey";
    this.ctx.fillRect(0, 0, this.canvasW, this.canvasH);
    this.ctx.drawImage(
      this.vCanvas,
      0 + this.shakeX,
      0 + this.shakeY,
      this.canvasW,
      this.canvasH,
    );
  }
  
  renderGame(ctx){
    this.player.render(ctx);
    this.camera.render(ctx);
    this.particleManager.render(ctx);
  }
  
  applyScreenShake(value) {
    this.screenShakeStrength = Math.max(value, this.screenShakeStrength);
  }
}

const game = new Game();
