let tooltipEl = null;
let debounceTimer = null;

// tooltip
function createTooltip(content) {
  if (tooltipEl) tooltipEl.remove();

  tooltipEl = document.createElement("div");
  tooltipEl.className = `lexiq-tooltip lexiq-definition`;
  tooltipEl.innerHTML = `
    <div class="lexiq-content">
      ${content}
    </div>
    <div class="lexiq-close" onclick="this.parentElement.remove()">×</div>
  `;

  document.body.appendChild(tooltipEl);
  setTimeout(() => tooltipEl.classList.add("lexiq-show"), 10);
}

// positioning
function positionTooltip(x, y) {
  if (!tooltipEl) return;

  const rect = tooltipEl.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let left = x + 15;
  let top = y - rect.height - 10;

  if (left + rect.width > viewportWidth) {
    left = x - rect.width - 15;
  }

  if (top < 0) {
    top = y + 25;
  }

  tooltipEl.style.left = left + "px";
  tooltipEl.style.top = top + "px";
}

// word meaning
async function fetchWordMeaning(word) {
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(
        word
      )}`
    );
    if (!res.ok) throw new Error("No definition found");
    const data = await res.json();

    // data is an array of entries
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry) throw new Error("No entry found");

    const phonetic =
      entry?.phonetics?.find((p) => p.text)?.text || entry?.phonetic || "";
    const meanings = entry?.meanings || [];

    let html = `
      <div class="lexiq-header">
        <h3>${entry.word}</h3>
        ${phonetic ? `<span class="lexiq-phonetic">${phonetic}</span>` : ""}
      </div>
    `;

    const displayMeanings = meanings.slice(0, 2);
    displayMeanings.forEach((meaning) => {
      const partOfSpeech = meaning.partOfSpeech || "";
      const definition = meaning.definitions[0]?.definition || "";
      const example = meaning.definitions[0]?.example || "";

      html += `
        <div class="lexiq-meaning">
          <span class="lexiq-pos">${partOfSpeech}</span>
          <p class="lexiq-definition">${definition}</p>
          ${
            example ? `<p class="lexiq-example">"${example}"</p>` : ""
          }
        </div>
      `;
    });

    return html;
  } catch (err) {
    return `
      <div class="lexiq-error">
        <h3>${word}</h3>
        <p>No definition found for this word.</p>
      </div>
    `;
  }
}

// handle text selection
document.addEventListener("mouseup", async (evt) => {
  if (debounceTimer) clearTimeout(debounceTimer);

  debounceTimer = setTimeout(async () => {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();

    if (!selectedText) return;

    const wordCount = selectedText.split(/\s+/).length;

    if (wordCount === 1) {
      const meaningHtml = await fetchWordMeaning(selectedText);
      createTooltip(meaningHtml);
      positionTooltip(evt.clientX, evt.clientY);
    }

    // auto-hide tooltip after 10s
    setTimeout(() => {
      if (tooltipEl && !tooltipEl.matches(":hover")) {
        tooltipEl.classList.remove("lexiq-show");
        setTimeout(() => {
          if (tooltipEl) tooltipEl.remove();
          tooltipEl = null;
        }, 300);
      }
    }, 10000);
  }, 150);
});

// Hide tooltip on click
document.addEventListener("click", (evt) => {
  if (tooltipEl && !tooltipEl.contains(evt.target)) {
    tooltipEl.classList.remove("lexiq-show");
    setTimeout(() => {
      if (tooltipEl) tooltipEl.remove();
      tooltipEl = null;
    }, 300);
  }
});

// Hide tooltip on Escape key
document.addEventListener("keydown", (evt) => {
  if (evt.key === "Escape" && tooltipEl) {
    tooltipEl.classList.remove("lexiq-show");
    setTimeout(() => {
      if (tooltipEl) tooltipEl.remove();
      tooltipEl = null;
    }, 300);
  }
});

// Handle page navigation
window.addEventListener("beforeunload", () => {
  if (tooltipEl) {
    tooltipEl.remove();
    tooltipEl = null;
  }
});
