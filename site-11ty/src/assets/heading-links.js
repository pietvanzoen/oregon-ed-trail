// pattern: imperative shell
// A button after each section heading that copies the section's address, as on GitHub. Added here, not in the build: it
// does nothing without JavaScript, and the search index and the "On this page" box read the built headings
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
      location.hash = id;
      status.textContent = "Couldn't copy the link. Copy it from the address bar.";
    }
    timer = setTimeout(() => {
      status.textContent = "";
    }, 5000);
  };

  for (const h of document.querySelectorAll("main article :is(h2,h3)[id]")) {
    // the heading, and what it names, are read out by this text alone, without the button's name
    const text = document.createElement("span");
    text.id = `${h.id}-text`;
    text.className = "h-text";
    text.append(...h.childNodes);
    const button = document.createElement("button");
    button.type = "button";
    button.id = `${h.id}-copy`;
    button.className = "h-link";
    button.setAttribute("aria-label", "Copy link to section:");
    button.setAttribute("aria-labelledby", `${button.id} ${text.id}`);
    button.innerHTML = '<svg class="i" aria-hidden="true" focusable="false"><use href="#i-link"/></svg>';
    button.addEventListener("click", () => copyLink(h.id));
    for (const el of [h, ...document.querySelectorAll(`[aria-labelledby="${h.id}"]`)])
      el.setAttribute("aria-labelledby", text.id);
    h.append(text, button);
  }
}
