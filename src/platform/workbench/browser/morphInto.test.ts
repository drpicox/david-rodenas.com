// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { morphInto } from "./morphInto";

describe("markup drawn again over what is there", () => {
  it("looks like the new markup", () => {
    const host = document.createElement("div");
    host.innerHTML = '<p class="a">one</p><span>two</span>';
    morphInto(host, '<p class="b">uno</p><em>dos</em><i>tres</i>');
    expect(host.innerHTML).toBe('<p class="b">uno</p><em>dos</em><i>tres</i>');
  });

  it("keeps an element that is the same one, changing its attributes, so it can be made to move", () => {
    const host = document.createElement("div");
    host.innerHTML = '<svg><rect data-key="bar:2024" height="10"></rect><rect data-key="bar:2025" height="20"></rect></svg>';
    const bar = host.querySelector('[data-key="bar:2025"]');
    morphInto(host, '<svg><rect data-key="bar:2025" height="30"></rect></svg>');
    expect(host.querySelector('[data-key="bar:2025"]')).toBe(bar);
    expect(bar?.getAttribute("height")).toBe("30");
    expect(host.querySelectorAll("rect").length).toBe(1);
  });

  /**
   * Moved, an element takes the keyboard off whatever in it has it, as a
   * browser takes it off what leaves the page: the way to how a picture is
   * worked out lost it where the picture above it went.
   */
  it("never moves the element the keyboard is on, or in: what is to stand before it is put before it, and what stood before it and is to stand after it is moved after it, which comes to the same", () => {
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = '<p>title</p><div>picture</div><p>caption</p><button data-key="how">How</button>';
    const how = host.querySelector("button")!;
    how.focus();
    morphInto(host, '<p>title</p><button data-key="how">How</button>');
    expect([host.innerHTML, host.querySelector("button"), document.activeElement]).toEqual(['<p>title</p><button data-key="how">How</button>', how, how]);
    host.innerHTML = '<ul><li data-key="a">a</li><li data-key="b"><button>b</button></li></ul>';
    const b = host.querySelector("button")!;
    b.focus();
    morphInto(host, '<ul><li data-key="b"><button>b</button></li><li data-key="a">a</li></ul>');
    expect([host.textContent, host.querySelector("button"), document.activeElement], "the keyboard in it").toEqual(["ba", b, b]);
    host.innerHTML = '<ul><li data-key="a"><button>a</button></li><li data-key="b">b</li></ul>';
    const a = host.querySelector("button")!;
    a.focus();
    morphInto(host, '<ul><li data-key="b">b</li><li data-key="a"><button>a</button></li></ul>');
    expect([host.textContent, host.querySelector("button"), document.activeElement], "the keyboard in what another is put before").toEqual(["ba", a, a]);
    host.remove();
  });

  it("finds a keyed element wherever it stands, and puts it where it now goes", () => {
    const host = document.createElement("div");
    host.innerHTML = '<ul><li data-key="a">a</li><li data-key="b">b</li></ul>';
    const b = host.querySelector('[data-key="b"]');
    morphInto(host, '<ul><li data-key="b">b</li><li data-key="a">a</li><li data-key="c">c</li></ul>');
    expect(host.querySelector("ul")?.firstElementChild).toBe(b);
    expect(host.textContent).toBe("bac");
  });

  /**
   * A place a bench fills itself, inside markup the frame draws: what is
   * unfolded under a picture of the board. Drawn again, its insides are the
   * bench's, and a field a hand is typing in there keeps the keyboard.
   */
  it("leaves the insides of an element marked as another's own as they are, its own attributes drawn again", () => {
    const host = document.createElement("div");
    document.body.append(host);
    host.innerHTML = '<figure data-key="card:a"><p>title</p><div class="slot" data-key="unfolded" data-own=""></div></figure>';
    const slot = host.querySelector(".slot")!;
    const field = document.createElement("input");
    slot.append(field);
    field.focus();
    morphInto(host, '<figure data-key="card:a"><p>new title</p><div class="slot open" data-key="unfolded" data-own=""></div></figure>');
    expect([host.querySelector(".slot"), slot.className, slot.firstChild, document.activeElement, host.querySelector("p")?.textContent]).toEqual([slot, "slot open", field, field, "new title"]);
    morphInto(host, '<figure data-key="card:a"><p>new title</p></figure>');
    expect(host.querySelector(".slot"), "gone with its insides, once the markup has it no more").toBeNull();
    host.remove();
  });
});
