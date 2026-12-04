import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  ViewEncapsulation,
  effect,
  input,
  model,
  output,
} from "@angular/core";
import type { FormValueControl } from "@angular/forms/signals";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TiptapEditorDirective } from "ngx-tiptap";

const HEADING_LEVELS = [2, 3] as const;
type HeadingLevel = (typeof HEADING_LEVELS)[number];

interface HeadingOption {
  label: string;
  value: "paragraph" | `heading-${HeadingLevel}`;
}

@Component({
  selector: "app-rich-text-editor",
  templateUrl: "./rich-text-editor.component.html",
  styleUrl: "./rich-text-editor.component.scss",
  changeDetection: ChangeDetectionStrategy.Eager,
  encapsulation: ViewEncapsulation.None,
  imports: [TiptapEditorDirective],
})
export class RichTextEditorComponent implements FormValueControl<string>, OnDestroy {
  /** The id of the visible label that names the editable area. */
  readonly labelledBy = input.required<string>();

  readonly value = model("");
  readonly disabled = input(false);
  readonly touch = output();

  readonly headingOptions: HeadingOption[] = [
    { label: "Párrafo", value: "paragraph" },
    { label: "Título", value: "heading-2" },
    { label: "Subtítulo", value: "heading-3" },
  ];

  /** The page that shows the content owns its only h1. */
  readonly editor = new Editor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [...HEADING_LEVELS] },
        link: { openOnClick: false },
        underline: {},
      }),
    ],
  });

  constructor() {
    effect(() => this.editor.setOptions({ editorProps: { attributes: { "aria-labelledby": this.labelledBy() } } }));
    effect(() => this.editor.setEditable(!this.disabled(), false));
    effect(() => this.load(this.value()));
    this.editor.on("update", ({ editor }) => this.value.set(editor.isEmpty ? "" : editor.getHTML()));
    this.editor.on("blur", () => this.touch.emit());
  }

  /** An empty editor holds `<p></p>` but reports "", so both count as the same content. */
  private load(content: string): void {
    const current = this.editor.isEmpty ? "" : this.editor.getHTML();
    if (current !== content) this.editor.commands.setContent(content, { emitUpdate: false });
  }

  get currentBlock(): HeadingOption["value"] {
    for (const level of HEADING_LEVELS) {
      if (this.editor.isActive("heading", { level })) return `heading-${level}`;
    }
    return "paragraph";
  }

  setBlock(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as HeadingOption["value"];
    const chain = this.editor.chain().focus();
    if (value === "paragraph") {
      chain.setParagraph().run();
      return;
    }
    chain.setHeading({ level: Number(value.slice("heading-".length)) as HeadingLevel }).run();
  }

  toggleBold(): void {
    this.editor.chain().focus().toggleBold().run();
  }

  toggleItalic(): void {
    this.editor.chain().focus().toggleItalic().run();
  }

  toggleUnderline(): void {
    this.editor.chain().focus().toggleUnderline().run();
  }

  toggleBulletList(): void {
    this.editor.chain().focus().toggleBulletList().run();
  }

  toggleOrderedList(): void {
    this.editor.chain().focus().toggleOrderedList().run();
  }

  setLink(): void {
    const currentHref = this.editor.getAttributes("link")["href"] as string | undefined;
    const href =
      typeof window === "undefined" ? null : window.prompt("Dirección del enlace", currentHref ?? "https://");
    if (href === null) return;
    const normalizedHref = href.trim();
    if (normalizedHref) {
      this.editor.chain().focus().setLink({ href: normalizedHref }).run();
    } else {
      this.editor.chain().focus().unsetLink().run();
    }
  }

  ngOnDestroy(): void {
    this.editor.destroy();
  }
}
