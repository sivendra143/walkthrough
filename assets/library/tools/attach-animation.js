/**
 * Rocketbox people: mount an avatar and play a Rocketbox animation clip.
 *
 * The clips in models/animations/ were authored for the same rig as the avatars
 * but in the animation file's own orientation, so a straight AnimationMixer bind
 * lays the person flat. Three things have to happen, in this order:
 *
 *   1. keep only the tracks that target a bone (drop the clip's root node tracks:
 *      Bip01, Bip01_Footsteps, MotionExtractionHelper),
 *   2. turn the avatar -90 degrees on X,
 *   3. after the mixer has posed the skeleton, drop it so the lowest point sits on y=0.
 *
 * Usage:
 *   const avatar = await loader.loadAsync('/assets/library/models/people/Female_Adult_01.glb');
 *   const walk   = await loader.loadAsync('/assets/library/models/animations/walk.glb');
 *   const holder = mountAvatar(avatar.scene, { facing: Math.PI });   // add holder to your scene
 *   const { mixer } = playClip(avatar.scene, walk.animations[0]);
 *   // in your render loop: mixer.update(delta)
 */
import * as THREE from 'three';

export function mountAvatar(root, { facing = 0, position = [0, 0, 0] } = {}) {
  root.rotation.set(-Math.PI / 2, 0, 0);
  const holder = new THREE.Group();
  holder.rotation.y = facing;
  holder.position.set(position[0], position[1], position[2]);
  holder.add(root);
  return holder;
}

export function playClip(avatarRoot, clip, { at = 0, loop = THREE.LoopRepeat } = {}) {
  const bones = new Set();
  avatarRoot.traverse((n) => { if (n.isBone) bones.add(n.name); });

  const filtered = clip.clone();
  filtered.tracks = filtered.tracks.filter((t) => bones.has(t.name.split('.')[0]));

  const mixer = new THREE.AnimationMixer(avatarRoot);
  const action = mixer.clipAction(filtered);
  action.setLoop(loop, loop === THREE.LoopOnce ? 1 : Infinity);
  action.play();
  mixer.setTime(at);
  mixer.update(0);

  // feet on the floor, whatever frame the clip starts on
  avatarRoot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(avatarRoot);
  avatarRoot.position.y -= box.min.y;

  return { mixer, action, clip: filtered };
}
