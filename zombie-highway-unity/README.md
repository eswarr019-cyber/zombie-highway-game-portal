# Zombie Highway Survival — Unity Starter

Single-player driving + shooting survival prototype.

## Setup in Unity 6 (URP)

1. Create a new **3D (URP)** project.
2. Copy the `Scripts` folder into `Assets/`.
3. Create an empty scene and save it as `MainGame`.

### Scene setup
- Create a long road (cube scaled or ProBuilder / simple mesh).
- Add a car GameObject:
  - Add Rigidbody (mass ~1200, drag 0.5)
  - Add `CarController` script
  - Tag it as **Player**
  - Create an empty child called `FirePoint` and assign it
- Create a simple bullet prefab (small sphere + Rigidbody + `Bullet` script)
- Create zombie prefab:
  - Capsule or model
  - Add NavMeshAgent
  - Add `ZombieAI` script
  - Tag as **Zombie**
- Bake a NavMesh on the road and surrounding area.
- Place several empty GameObjects as spawn points and assign them in GameManager.
- Add a Canvas with Text elements for Fuel / Score / Wave and assign them in GameManager.

### Controls
- W/S or Up/Down — accelerate / reverse
- A/D or Left/Right — steer
- Left mouse / Ctrl — shoot

### Next improvements
- Proper health system for the car
- Upgrade system (weapon damage, speed, armor)
- Better zombie variety and animations
- Fuel consumption while driving
- WebGL export + embed in the portal

This is a solid starting prototype. Drop the scripts into Unity and build the scene around them.
