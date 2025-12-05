export default class MainScene extends Phaser.Scene {
  constructor() {
    super('Main');
    this.speed = 200;
  }

  create() {
    // create the player as a physics-enabled sprite using the generated texture
    this.player = this.physics.add.sprite(400, 300, 'player');
    this.player.setCollideWorldBounds(true);

    // simple camera follow for larger levels later
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    // input
    this.cursors = this.input.keyboard.createCursorKeys();

    // HUD text
    this.add.text(10, 10, 'Phaser 2D Template — Use arrows to move', { font: '16px Arial', fill: '#ffffff' }).setScrollFactor(0);
  }

  update(time, delta) {
    const speed = this.speed;
    const player = this.player;
    player.body.setVelocity(0);

    if (this.cursors.left.isDown) {
      player.body.setVelocityX(-speed);
    } else if (this.cursors.right.isDown) {
      player.body.setVelocityX(speed);
    }

    if (this.cursors.up.isDown) {
      player.body.setVelocityY(-speed);
    } else if (this.cursors.down.isDown) {
      player.body.setVelocityY(speed);
    }

    // normalize and scale the velocity so diagonal movement isn't faster
    player.body.velocity.normalize().scale(speed);
  }
}
