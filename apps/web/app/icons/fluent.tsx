import paths from "./fluent-paths.json";

export type GlyphName = keyof typeof paths;
export function Glyph({ name, size = 20 }: { name: GlyphName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export const navigationGlyphs: Record<string, GlyphName> = {
  Overview: "home",
  "Folder Explorer": "folder",
  "Reporting cycles": "add_circle",
  "Regulatory returns": "folder",
  Dependencies: "branch",
  "Reporting calendar": "calendar",
  "Data mapping": "data_bar_vertical",
  "Department inputs": "database",
  "Validation center": "shield_checkmark",
  "Approval center": "clipboard_checkmark",
  "Export center": "arrow_download",
  "Job monitor": "pulse",
  "Agent workflows": "rocket",
  "Knowledge base": "book_open",
  "Audit trail": "history",
};
