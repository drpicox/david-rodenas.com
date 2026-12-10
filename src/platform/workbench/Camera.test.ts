import { describe, expect, it } from "vitest";
import { Camera } from "./Camera";

describe("where the canvas looks", () => {
  it("turns a point of the screen into a point of the blueprint", () => {
    expect(new Camera(100, 50, 2).toWorld(300, 150)).toEqual({ x: 100, y: 50 });
  });

  it("zooms about the pointer, keeping the point under it where it is", () => {
    const camera = new Camera(0, 0, 1);
    const before = camera.toWorld(200, 100);
    camera.zoomAt(200, 100, 1.5);
    expect(camera.zoom).toBe(1.5);
    expect(camera.toWorld(200, 100)).toEqual(before);
  });

  it("never zooms nearer or further than can be read", () => {
    const camera = new Camera();
    camera.zoomAt(0, 0, 100);
    expect(camera.zoom).toBe(2);
    camera.zoomAt(0, 0, 0.0001);
    expect(camera.zoom).toBe(0.25);
  });

  it("fits all of a blueprint in view, centred, never nearer than as it is", () => {
    const camera = new Camera();
    camera.fit({ x: 0, y: 0, width: 1000, height: 200 }, { width: 564, height: 400 });
    expect(camera.zoom).toBe(0.5);
    expect(camera.toWorld(282, 200)).toEqual({ x: 500, y: 100 });
    camera.fit({ x: 40, y: 40, width: 100, height: 100 }, { width: 600, height: 400 });
    expect(camera.zoom).toBe(1);
  });

  describe("bringing a box into view", () => {
    const view = { width: 600, height: 400 };

    it("moves not at all when it is in view already, inside a margin", () => {
      const camera = new Camera(10, 20, 1);
      camera.reveal({ x: 100, y: 100, width: 200, height: 100 }, view);
      expect([camera.x, camera.y]).toEqual([10, 20]);
    });

    it("moves no more than it has to, so that it stands a margin inside the edge it was out past", () => {
      const camera = new Camera(0, 0, 0.5);
      camera.reveal({ x: 1300, y: 900, width: 200, height: 100 }, view, 24);
      expect([camera.x, camera.y]).toEqual([600 - 24 - 1500 * 0.5, 400 - 24 - 1000 * 0.5]);
      camera.reveal({ x: -100, y: -60, width: 100, height: 60 }, view, 24);
      expect(camera.toWorld(24, 24)).toEqual({ x: -100, y: -60 });
    });

    it("keeps the left and top edges of a box bigger than the view in view, where it begins", () => {
      const camera = new Camera(0, 0, 1);
      camera.reveal({ x: 100, y: 100, width: 2000, height: 1000 }, view, 24);
      expect(camera.toWorld(24, 24)).toEqual({ x: 100, y: 100 });
    });
  });

  it("centres a point of the blueprint in the view, as near as it was", () => {
    const camera = new Camera(5, 5, 0.5);
    camera.centre({ x: 400, y: 200 }, { width: 600, height: 400 });
    expect(camera.zoom).toBe(0.5);
    expect(camera.toWorld(300, 200)).toEqual({ x: 400, y: 200 });
  });

  it("zooms with two fingers moving apart about the point between them, and carries the view with them: what was between them stays between them", () => {
    const camera = new Camera(0, 0, 1);
    const between = camera.toWorld(150, 100);
    camera.pinch(
      [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
      ],
      [
        { x: 40, y: 150 },
        { x: 240, y: 150 },
      ],
    );
    expect(camera.zoom).toBe(2);
    expect(camera.toWorld(140, 150)).toEqual(between);
  });
});
