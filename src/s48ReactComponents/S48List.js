import { Box } from "@mui/system";
import Link from "next/link";

// Simple list component for rendering data with shape { count, objects }
// Props:
// - data: { count: number, objects: Array<any> }
// - hrefFor: (obj) => string | UrlObject (Next.js Link href)
// - labelFor: (obj) => string (text to display)
// - emptyText?: string
// - ulStyle?: React.CSSProperties
// - liStyle?: React.CSSProperties
export function LoadingBox({ style, children, sx}) {
  const defaultSxFn = (theme) => ({
    backgroundColor:
      theme?.palette?.mode === "dark" ? "#444" : "#f4f4f4ff",
    width: "100%",
    maxWidth: 650,
    height: 80,
    borderRadius: 2,
    ...(style || {}),
  });

  let mergedSx;
  if (Array.isArray(sx)) {
    // put default first so later entries in the array can override it
    mergedSx = [defaultSxFn, ...sx];
  } else if (typeof sx === "function") {
    mergedSx = (theme) => ({
      ...defaultSxFn(theme),
      ...sx(theme),
    });
  } else {
    // object or undefined/null
    mergedSx = { ...defaultSxFn(undefined), ...(sx || {}) };
    // wrap object into a function to preserve theme usage for default values
    mergedSx = (theme) => ({ ...defaultSxFn(theme), ...(sx || {}) });
  }

  return <Box sx={mergedSx}>{children}</Box>;
}

export default function S48List({
  data,
  hrefFor = () => "#",
  labelFor = (obj) =>
    obj?.objName ?? obj?.name ?? obj?.title ?? String(obj?.obId ?? ""),
  emptyText = "No items found.",
  // Text to show while the list is fetching
  loadingText = "",
  ulStyle,
  liStyle,
  // Optional vertical spacing between items (number = px or any CSS length)
  spacing,
  // Custom renderer for list item content; receives { obj }.
  // S48List owns the <li> wrappers; ItemComponent renders content only.
  ItemComponent,
  // If provided, controls whether the list should currently be fetching.
  // Wrappers compute this from required keys (e.g., parentId && namespace).
  ready = true,
 loadingBoxSx,
  loadingBoxStyle
}) {
  const isLoading = ready !== false && (data == null || data?.loaded === false);

  if (isLoading)
    return <LoadingBox sx={loadingBoxSx} style={loadingBoxStyle}>{loadingText}</LoadingBox>;

  const count = data?.count || 0;
  const items = Array.isArray(data?.objects) ? data.objects : [];
  const searchApplied = !!data?.searchApplied;

  if (count <= 0 || items.length === 0) {
    // Only show emptyText when a search has been applied; otherwise stay quiet
    return searchApplied ? <div>{emptyText}</div> : null;
  }

  return (
    <ul
      style={{
        margin: 0,
        paddingLeft: 0,
        listStyle: "none",
        ...(ulStyle || {}),
      }}
    >
      {items.map((obj) => (
        <li
          key={obj?.obId ?? labelFor(obj)}
          style={{
            ...(liStyle || {}),
            ...(spacing != null
              ? {
                  marginBottom:
                    typeof spacing === "number" ? `${spacing}px` : spacing,
                }
              : {}),
          }}
        >
          {ItemComponent ? (
            <ItemComponent obj={obj} />
          ) : (
            <Link href={hrefFor(obj)}>{labelFor(obj)}</Link>
          )}
        </li>
      ))}
    </ul>
  );
}
