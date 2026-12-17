const T = window.StudioThree;
const { GLTFLoader } = T;
// A paused timeline controls the exact sample. There is no requestAnimationFrame loop.
export async function studioModel(canvas, shot, clock) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(canvas.width, canvas.height, false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(
      33,
      canvas.width / canvas.height,
      0.01,
      200,
    );
  const manager = new T.LoadingManager();
  manager.setURLModifier((url) => {
    if (url.startsWith('blob:') || url.startsWith('data:') || url === shot.glb)
      return url;
    throw Error('Use a self-contained GLB');
  });
  const loader = new GLTFLoader(manager);

  const gltf = await loader.loadAsync(shot.glb);
  const model = gltf.scene;
  const box = new T.Box3().setFromObject(model),
    center = box.getCenter(new T.Vector3());
  const radius = box.getSize(new T.Vector3()).length() / 2;
  model.position.sub(center);
  const pivot = new T.Group();
  pivot.add(model);
  scene.add(pivot);
  const light = new T.DirectionalLight(0xffebcf, 3.1);
  light.position.set(4, 6, 5);
  scene.add(light, new T.HemisphereLight(0xfffaf4, 0xa3aaba, 2.1));
  const mixer = new T.AnimationMixer(model);
  const clip = gltf.animations[0];
  if (clip)
    mixer.clipAction(clip).setLoop(T.LoopOnce, 1).play().clampWhenFinished =
      true;
  const distance = (radius * 3.9) / Math.min(1, camera.aspect);
  camera.near = distance / 100;
  camera.far = distance * 4;
  camera.updateProjectionMatrix();
  clock.repaint = () => {
    const u = clock.time / shot.duration;
    if (clip)
      mixer.setTime(Math.min(clip.duration - 0.0001, clip.duration * u));
    const angle = 0.34 * Math.sin(u * 2 * Math.PI);
    camera.position.set(
      distance * Math.sin(angle),
      distance * 0.2,
      distance * Math.cos(angle),
    );
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };
  clock.repaint();
}
