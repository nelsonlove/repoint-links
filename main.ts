import {
  App,
  FuzzySuggestModal,
  Modal,
  Notice,
  Plugin,
  Setting,
  TFile,
} from "obsidian";

/**
 * Matches a wikilink and splits it into:
 *   1 = target        (before # or | or ]] )
 *   2 = subpath       (#heading / #^block, optional, includes the '#')
 *   3 = alias         (|display, optional, includes the '|')
 */
const WIKILINK_RE = /\[\[([^\[\]|#]+)(#[^\[\]|]*)?(\|[^\[\]]*)?\]\]/g;

function normalize(name: string): string {
  return name.trim().toLowerCase();
}

export default class RepointLinksPlugin extends Plugin {
  async onload() {
    this.addRibbonIcon("link", "Repoint links", () => this.startFlow());

    this.addCommand({
      id: "repoint-broken-link",
      name: "Repoint a link at a note",
      callback: () => this.startFlow(),
    });
  }

  /** Step 1: ask for the link name, then Step 2: pick the target note. */
  startFlow() {
    new LinkNameModal(this.app, (linkName) => {
      new NotePickerModal(this.app, linkName, (target) => {
        void this.repoint(linkName, target);
      }).open();
    }).open();
  }

  async repoint(linkName: string, target: TFile) {
    const wanted = normalize(linkName);
    const files = this.app.vault.getMarkdownFiles();

    let filesChanged = 0;
    let linksChanged = 0;

    for (const file of files) {
      // Fresh link text relative to this source file (shortest unambiguous form).
      const newTarget = this.app.metadataCache.fileToLinktext(
        target,
        file.path,
        true,
      );

      let touched = 0;
      await this.app.vault.process(file, (data) => {
        return data.replace(
          WIKILINK_RE,
          (match, tgt: string, sub = "", alias = "") => {
            if (normalize(tgt) !== wanted) return match;
            touched++;
            return `[[${newTarget}${sub}${alias}]]`;
          },
        );
      });

      if (touched > 0) {
        filesChanged++;
        linksChanged += touched;
      }
    }

    if (linksChanged === 0) {
      new Notice(`No [[${linkName}]] links found.`);
    } else {
      new Notice(
        `Repointed ${linksChanged} link${linksChanged === 1 ? "" : "s"} ` +
          `in ${filesChanged} note${filesChanged === 1 ? "" : "s"} → ${target.basename}.`,
      );
    }
  }
}

/** A tiny modal with a text field: "Name your link". */
class LinkNameModal extends Modal {
  private value = "";
  private submitted = false;

  constructor(
    app: App,
    private onSubmit: (linkName: string) => void,
  ) {
    super(app);
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h3", { text: "Name your link" });

    new Setting(contentEl)
      .setName("Link text")
      .setDesc("The name inside [[ ]] you want to repoint, e.g. Foo Bar")
      .addText((text) => {
        text.setPlaceholder("Link name");
        text.onChange((v) => (this.value = v));
        text.inputEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            this.submit();
          }
        });
        window.setTimeout(() => text.inputEl.focus(), 0);
      });

    new Setting(contentEl).addButton((btn) =>
      btn
        .setButtonText("Choose a note…")
        .setCta()
        .onClick(() => this.submit()),
    );
  }

  private submit() {
    const name = this.value.trim();
    if (!name) {
      new Notice("Enter a link name first.");
      return;
    }
    this.submitted = true;
    this.close();
    this.onSubmit(name);
  }

  onClose() {
    this.contentEl.empty();
    // If closed without submitting, do nothing — the flow is cancelled.
    if (!this.submitted) return;
  }
}

/** Step 2: the standard fuzzy note picker: "Choose a note". */
class NotePickerModal extends FuzzySuggestModal<TFile> {
  constructor(
    app: App,
    linkName: string,
    private onChoose: (target: TFile) => void,
  ) {
    super(app);
    this.setPlaceholder(`Choose a note to point [[${linkName}]] at…`);
  }

  getItems(): TFile[] {
    return this.app.vault.getMarkdownFiles();
  }

  getItemText(file: TFile): string {
    return file.path;
  }

  onChooseItem(file: TFile) {
    this.onChoose(file);
  }
}
