// A style can expose layers before Mapbox permits changing them. Wait for
// readiness, and reapply after style replacement without mutating on every idle.
export function onMapStyleReady(map, update) {
  let active = true;
  const sync = () => {
    if (!active) return;
    map.off("idle", sync);
    if (!map.isStyleLoaded()) {
      map.on("idle", sync);
      return;
    }
    update();
  };
  const stop = () => {
    active = false;
    map.off("style.load", sync);
    map.off("idle", sync);
    map.off("remove", stop);
  };
  map.on("style.load", sync);
  map.on("remove", stop);
  sync();
  return stop;
}
