# Zombie Highway Survival — Unity Prototype (Deadlane)

More complete single-player driving + shooting survival game.

## Features in this version
- Car driving + shooting
- Zombie AI that chases and damages the car
- Fuel system (drains while driving, pickups restore)
- Car health system
- Wave progression
- Upgrade system (speed, damage, armor) using score
- Game Over (out of fuel or car destroyed)

## Setup in Unity 6 (URP)
1. Create a new 3D (URP) project.
2. Copy the entire `Scripts` folder into `Assets/`.
3. Build a long highway scene.
4. Add car with Rigidbody + `CarController` + `CarHealth`, tag **Player**.
5. Create bullet and zombie prefabs (zombie needs NavMeshAgent + `ZombieAI`, tag **Zombie**).
6. Bake NavMesh.
7. Add GameManager to an empty object and assign UI texts + prefabs + spawn points.
8. Optional: Add `UpgradeSystem` and wire buttons for upgrades.

## Controls
- WASD / Arrows — drive
- Left mouse — shoot

## Next steps
- Add upgrade UI buttons that call UpgradeSystem methods
- Better zombie models and animations
- Sound and particle effects
- WebGL build and embed in the Deadlane portal
