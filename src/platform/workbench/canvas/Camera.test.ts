import { describe, expect, it } from "vitest";
import { LEGIBLE } from "../../blueprint/layout/LEGIBLE";
import { Camera } from "./Camera";

/** The point of the blueprint a point of the view looks at, to a millionth of a pixel: a zoom like LEGIBLE has no exact binary fraction. */
const seenAt = (camera: Camera, px: number, py: number) => {
  const { x, y } = camera.toWorld(px, py);
  return { x: Math.round(x * 1e6) / 1e6, y: Math.round(y * 1e6) / 1e6 };
};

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
    camera.fit({ bounds: { x: 0, y: 0, width: 1000, height: 200 } }, { width: 564, height: 400 });
    expect(camera.zoom).toBe(0.5);
    expect(camera.toWorld(282, 200)).toEqual({ x: 500, y: 100 });
    camera.fit({ bounds: { x: 40, y: 40, width: 100, height: 100 } }, { width: 600, height: 400 });
    expect(camera.zoom).toBe(1);
  });

  describe("fitting no further than its titles can be read", () => {
    const flow = { x: 100, y: 50, width: 3000, height: 400 };
    const view = { width: 900, height: 700 };

    it("stops there, and shows the flow from where its data comes in: its left edge a margin inside the view's, its height in the middle", () => {
      const camera = new Camera();
      camera.fit({ bounds: flow, least: LEGIBLE }, view);
      expect(camera.zoom).toBe(LEGIBLE);
      expect(seenAt(camera, 32, 350)).toEqual({ x: 100, y: 250 });
    });

    it("shows the top of a flow too tall to stand whole in the view that near", () => {
      const camera = new Camera();
      camera.fit({ bounds: { ...flow, height: 2000 }, least: LEGIBLE }, view);
      expect(seenAt(camera, 32, 32)).toEqual({ x: 100, y: 50 });
    });

    it("looks at what is chosen instead, in the middle of the view, where there is something chosen", () => {
      const camera = new Camera();
      camera.fit({ bounds: flow, least: LEGIBLE, chosen: { x: 2000, y: 100, width: 236, height: 120 } }, view);
      expect(camera.zoom).toBe(LEGIBLE);
      expect(seenAt(camera, 450, 350)).toEqual({ x: 2118, y: 160 });
    });

    /**
     * +, − and Fit stand over the canvas at its right edge, and the review of
     * the step that put them there found the box Fit left at that edge under
     * them, its caption and its foot covered.
     */
    it("fits the whole clear of what stands over the view's right edge, by a little, centred in the rest; what stands less far in than its margin changes nothing", () => {
      const camera = new Camera();
      camera.fit({ bounds: { x: 0, y: 0, width: 1000, height: 200 }, least: LEGIBLE, aside: 52 }, { width: 1092, height: 400 });
      expect([camera.zoom, seenAt(camera, 32, 200), seenAt(camera, 1092 - 52 - 8, 200)]).toEqual([1, { x: 0, y: 100 }, { x: 1000, y: 100 }]);
      const near = new Camera();
      near.fit({ bounds: { x: 0, y: 0, width: 1000, height: 200 }, aside: 20 }, { width: 1064, height: 400 });
      expect([near.zoom, seenAt(near, 32, 200)]).toEqual([1, { x: 0, y: 100 }]);
    });

    it("fits the whole, centred, when it stands whole in the view that near or nearer", () => {
      const camera = new Camera();
      camera.fit({ bounds: { x: 0, y: 0, width: 1000, height: 400 }, least: LEGIBLE, chosen: { x: 0, y: 0, width: 236, height: 120 } }, view);
      expect(camera.zoom).toBeCloseTo(0.836, 3);
      expect(seenAt(camera, 450, 350)).toEqual({ x: 500, y: 200 });
    });
  });

  describe("the room it looks in, resized", () => {
    const flow = { x: 0, y: 0, width: 2000, height: 400 };

    it("keeps what was in the middle of the view in the middle, as near as it was, once moved by hand", () => {
      const camera = new Camera(-300, 40, 0.5);
      const middle = camera.toWorld(400, 300);
      camera.resized({ width: 800, height: 600 }, { width: 1400, height: 900 }, { bounds: flow });
      expect(camera.zoom).toBe(0.5);
      expect(camera.toWorld(700, 450)).toEqual(middle);
    });

    it("fits again, in the room it has now, while it looks as Fit left it", () => {
      const camera = new Camera();
      camera.fit({ bounds: flow }, { width: 564, height: 400 });
      camera.resized({ width: 564, height: 400 }, { width: 1064, height: 600 }, { bounds: flow });
      expect(camera.zoom).toBe(0.5);
      expect(camera.toWorld(532, 300)).toEqual({ x: 1000, y: 200 });
    });

    it("looks as Fit left it until a hand moves it: dragged, zoomed, pinched, or moved to bring something into view", () => {
      const fitted = () => {
        const camera = new Camera();
        camera.fit({ bounds: flow }, { width: 600, height: 400 });
        return camera;
      };
      expect(fitted().fitted).toBe(true);
      expect(new Camera().fitted, "never fitted").toBe(false);
      const dragged = fitted();
      dragged.panBy(10, 0);
      const moved = fitted();
      moved.moveTo(moved.x, moved.y + 5);
      const zoomed = fitted();
      zoomed.zoomAt(10, 10, 1.2);
      const centred = fitted();
      centred.centre({ x: 50, y: 50 }, { width: 600, height: 400 });
      const revealed = fitted();
      revealed.reveal({ x: 5000, y: 0, width: 100, height: 100 }, { width: 600, height: 400 });
      expect([dragged, moved, zoomed, centred, revealed].map((camera) => camera.fitted)).toEqual([false, false, false, false, false]);
      const still = fitted();
      still.panBy(0, 0);
      still.moveTo(still.x, still.y);
      still.reveal({ x: 0, y: 0, width: 10, height: 10 }, { width: 600, height: 400 });
      expect(still.fitted, "nothing moved").toBe(true);
    });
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
      camera.reveal({ x: 1300, y: 900, width: 200, height: 100 }, view, undefined, 24);
      expect([camera.x, camera.y]).toEqual([600 - 24 - 1500 * 0.5, 400 - 24 - 1000 * 0.5]);
      camera.reveal({ x: -100, y: -60, width: 100, height: 60 }, view, undefined, 24);
      expect(camera.toWorld(24, 24)).toEqual({ x: -100, y: -60 });
    });

    it("keeps the left and top edges of a box bigger than the view in view, where it begins", () => {
      const camera = new Camera(0, 0, 1);
      camera.reveal({ x: 100, y: 100, width: 2000, height: 1000 }, view, undefined, 24);
      expect(camera.toWorld(24, 24)).toEqual({ x: 100, y: 100 });
    });

    /** A Sum up put beside A year a row, the canvas run past the window's top, had its title under the line held there. */
    it("brings it into the part of the view a reader sees, where something stands over the rest or it runs out of the window: below what covers its top, above what covers its foot", () => {
      const camera = new Camera(0, 0, 1);
      camera.reveal({ x: 100, y: 10, width: 200, height: 100 }, view, { top: 46, bottom: 400 }, 24);
      expect(camera.toWorld(100, 46 + 24), "its top edge a margin under what covers the view's").toEqual({ x: 100, y: 10 });
      camera.reveal({ x: 100, y: 300, width: 200, height: 100 }, view, { top: 0, bottom: 250 }, 24);
      expect(camera.toWorld(100, 250 - 24), "its foot a margin over the end of what is seen").toEqual({ x: 100, y: 400 });
      const still = new Camera(10, 20, 1);
      still.reveal({ x: 100, y: 100, width: 200, height: 100 }, view, { top: 46, bottom: 250 });
      expect([still.x, still.y], "seen already").toEqual([10, 20]);
    });

    it("brings it into the whole view where too little of it is seen to hold a margin, as where it will be once the view is scrolled to", () => {
      const camera = new Camera(0, 0, 1);
      camera.reveal({ x: 100, y: 500, width: 200, height: 100 }, view, { top: 400, bottom: 400 }, 24);
      expect(camera.toWorld(100, 400 - 24), "none of it seen").toEqual({ x: 100, y: 600 });
    });
  });

  /** Where the board takes a reader, to the node that works a picture out or the step that holds one back: on a phone the whole was fitted so far off that a node's title was 3 pixels tall. */
  describe("looking at a box to read it", () => {
    const view = { width: 600, height: 400 };

    it("comes as near as a title can be read, where it looked from further, and has the box in the middle of the view", () => {
      const camera = new Camera(0, 0, 0.3);
      camera.fitted = true;
      camera.lookAt({ x: 1000, y: 500, width: 236, height: 120 }, view, LEGIBLE);
      expect(camera.zoom).toBe(LEGIBLE);
      expect(seenAt(camera, 300, 200)).toEqual({ x: 1118, y: 560 });
      expect(camera.fitted, "no longer as Fit left it").toBe(false);
    });

    it("is no longer as Fit left it once it comes nearer, though the box stood in the middle of the view already", () => {
      const camera = new Camera(300, 200, 0.3);
      camera.fitted = true;
      camera.lookAt({ x: -50, y: -50, width: 100, height: 100 }, view, LEGIBLE);
      expect([camera.x, camera.y, camera.zoom, camera.fitted]).toEqual([300, 200, LEGIBLE, false]);
    });

    it("stays as near as it is, from there or nearer, the box in the middle of the view", () => {
      const camera = new Camera(10, 20, 1.5);
      camera.lookAt({ x: 100, y: 100, width: 200, height: 100 }, view, LEGIBLE);
      expect(camera.zoom).toBe(1.5);
      expect(camera.toWorld(300, 200)).toEqual({ x: 200, y: 150 });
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
