import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { onMapStyleReady } from "./onMapStyleReady.js";

class LoadingMap extends EventEmitter {
  ready = false;
  visibility = "visible";
  isStyleLoaded() { return this.ready; }
  // Layers can already exist while the style is still loading.
  getLayer() { return { id: "study-imagery" }; }
  setLayoutProperty(_id, _property, value) {
    if (!this.ready) throw new Error("Style is not done loading");
    this.visibility = value;
  }
}

test("waits before hiding an existing layer during style loading", () => {
  const map = new LoadingMap();
  const stop = onMapStyleReady(map, () => map.setLayoutProperty("study-imagery", "visibility", "none"));
  assert.equal(map.visibility, "visible");
  map.emit("style.load");
  assert.equal(map.visibility, "visible");
  map.ready = true;
  map.emit("idle");
  assert.equal(map.visibility, "none");
  stop();
});

test("updates an already loaded style without waiting", () => {
  const map = new LoadingMap();
  map.ready = true;
  let updates = 0;
  const stop = onMapStyleReady(map, () => updates++);
  assert.equal(updates, 1);
  map.emit("idle");
  assert.equal(updates, 1);
  stop();
});

test("restores imagery after style replacement, waiting for readiness again", () => {
  const map = new LoadingMap();
  map.ready = true;
  let updates = 0;
  const stop = onMapStyleReady(map, () => updates++);
  map.ready = false;
  map.emit("style.load");
  assert.equal(updates, 1);
  map.ready = true;
  map.emit("idle");
  assert.equal(updates, 2);
  map.emit("idle");
  assert.equal(updates, 2);
  stop();
});

test("cancels a pending imagery selection when the user switches again", () => {
  const map = new LoadingMap();
  let oldSelectionUpdates = 0;
  const stopOld = onMapStyleReady(map, () => oldSelectionUpdates++);
  stopOld();
  const stopNew = onMapStyleReady(map, () => map.setLayoutProperty("study-imagery", "visibility", "none"));
  map.ready = true;
  map.emit("style.load");
  assert.equal(oldSelectionUpdates, 0);
  assert.equal(map.visibility, "none");
  stopNew();
  assert.equal(map.eventNames().length, 0);
});

test("map removal cancels pending changes and removes listeners", () => {
  const map = new LoadingMap();
  let updates = 0;
  const stop = onMapStyleReady(map, () => updates++);
  map.emit("remove");
  map.ready = true;
  map.emit("style.load");
  map.emit("idle");
  assert.equal(updates, 0);
  assert.equal(map.eventNames().length, 0);
  stop();
});
