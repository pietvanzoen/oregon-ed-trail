// pattern: imperative shell
// Copy-link buttons on the section headings, which the build made links to themselves (layout.js)
{
  const status = Object.assign(document.createElement("p"), { className: "copy-status" });
  status.setAttribute("role", "status");
  document.body.append(status);
  let timer;

  const copyLink = async (id) => {
    clearTimeout(timer);
    status.textContent = ""; // so a second click is announced again
    try {
      await navigator.clipboard.writeText(new URL(`#${id}`, location.href).href);
      status.textContent = "Link copied.";
    } catch {
      history.replaceState(history.state, "", `#${id}`);
      status.textContent = "Couldn't copy the link. Copy it from the address bar.";
    }
    timer = setTimeout(() => {
      status.textContent = "";
    }, 5000);
  };

  for (const heading of document.querySelectorAll("main article :is(h2,h3)[id]")) {
    let text = heading.querySelector(":scope > .h-text");
    if (!text) {
      // a heading that holds another link isn't a link itself, so its text needs an element to be labelled by
      text = document.createElement("span");
      text.className = "h-text";
      text.append(...heading.childNodes);
    }
    text.id = `${heading.id}-text`;
    const button = document.createElement("button");
    button.type = "button";
    button.id = `${heading.id}-copy`;
    button.className = "h-link";
    button.setAttribute("aria-label", "Copy link to section:");
    button.setAttribute("aria-labelledby", `${button.id} ${text.id}`);
    button.innerHTML = '<svg class="i" aria-hidden="true" focusable="false"><use href="#i-link"/></svg>';
    button.addEventListener("click", () => copyLink(heading.id));
    // the heading, and what it names, are read out by this text alone, without the button's name
    for (const el of [heading, ...document.querySelectorAll(`[aria-labelledby="${heading.id}"]`)])
      el.setAttribute("aria-labelledby", text.id);
    heading.append(text, button);
  }
}
