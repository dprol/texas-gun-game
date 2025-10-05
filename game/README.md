# Texas Gun Range

A realistic shooting range game with Texas-themed backgrounds and country music.

## Files Structure

```
game/
├── index.html       - Main HTML file
├── styles.css       - All styling
├── game.js          - Game logic (JavaScript class-based)
├── gun.png          - Weapon cursor image
├── gun.jpg          - Alternative weapon image
└── README.md        - This file
```

## How to Play

1. Open `index.html` in your browser
2. Enter your name
3. Click to shoot at the target
4. Hit the target rings to score points:
   - Center (Gold): 10 points
   - Red ring: 6 points
   - Blue ring: 4 points
   - Black ring: 2 points
   - White ring: 1 point

## Controls

- **Click**: Shoot (each shot uses 1 target and 1 bullet)

## Round System

- 10 targets per round
- Must reach goal score to advance
- Goal increases each round (+30 points)
- Target distance changes each round
- Background changes each round

## Features

- ✅ Realistic gunshot sound
- ✅ Texas country background music (procedurally generated)
- ✅ Visual bullet counter (10 bullets = 10 targets)
- ✅ Animated bullet impacts with flash effects
- ✅ Bullet holes on target
- ✅ Progressive difficulty
- ✅ Score tracking
- ✅ Multiple Texas-themed backgrounds
- ✅ Muzzle flash animations
- ✅ Moving targets with increasing speed per round
