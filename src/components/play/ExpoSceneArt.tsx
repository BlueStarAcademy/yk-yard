export function ExpoMainScene() {
  return (
    <img
      className="yk-expo-scene"
      src="/images/play/expo/main-bg.webp?v=clay2"
      alt=""
      draggable={false}
    />
  );
}

export function ExpoPlayScene({ holding: _holding }: { holding?: boolean }) {
  return (
    <img
      className="yk-expo-scene"
      src="/images/play/expo/play-bg.webp?v=clay2"
      alt=""
      draggable={false}
    />
  );
}
